use crate::{
    backend::Backend, AudioSource, Error, Event, ProviderEventReceiver, ProviderEventSender,
    PROFILE,
};
use mimi_runtime::{
    clients::transport::provider_events::provider_event_channel,
    core::audio::pending_pcm::{PendingPcmGate, PendingPcmGuard},
};
use std::{future::Future, time::Duration};
use tokio::{sync::mpsc, task::JoinHandle, time::timeout};

const FRAME: usize = 1024; // 512 samples, mono s16le, 16 kHz
const PAD: usize = 8;
const END: usize = 19;
const MAX: usize = 375;
const QUEUE: usize = 32;
const DEADLINE: Duration = Duration::from_secs(6);

struct Packet {
    revision: u64,
    pcm: Vec<u8>,
    _pending: PendingPcmGuard,
}

pub struct Provider {
    lane: AudioSource,
    tx: Option<mpsc::Sender<Packet>>,
    events: ProviderEventSender,
    pending: PendingPcmGate,
    worker: Option<JoinHandle<Result<(), Error>>>,
}

impl Provider {
    pub(crate) fn start(
        lane: AudioSource,
        backend: impl Backend,
        select: impl FnOnce(&str) -> bool,
    ) -> Result<(Self, ProviderEventReceiver), Error> {
        let (events, rx) = provider_event_channel();
        let (tx, input) = mpsc::channel(QUEUE);
        events
            .send(Event::SessionCreated)
            .map_err(|_| Error::Closed)?;
        if !select(PROFILE) {
            return Err(Error::Selection);
        }
        let sink = events.clone();
        let worker = tokio::spawn(async move {
            let result = run(backend, input, &sink).await;
            if let Err(e) = &result {
                let _ = sink.send(Event::Error {
                    code: "offline_caption_failed".into(),
                    message: e.to_string(),
                });
            }
            result
        });
        Ok((
            Self {
                lane,
                tx: Some(tx),
                events,
                pending: PendingPcmGate::default(),
                worker: Some(worker),
            },
            rx,
        ))
    }

    /// Nonblocking. Retry Full using the same packet or stop this lane.
    pub fn push(&self, lane: AudioSource, pcm: &[u8]) -> Result<(), Error> {
        if lane != self.lane || pcm.is_empty() || pcm.len() > 3200 || !pcm.len().is_multiple_of(2) {
            return Err(Error::Input);
        }
        let permit = self
            .tx
            .as_ref()
            .ok_or(Error::Closed)?
            .try_reserve()
            .map_err(|e| {
                if matches!(e, mpsc::error::TrySendError::Full(_)) {
                    Error::Full
                } else {
                    Error::Closed
                }
            })?;
        permit.send(Packet {
            revision: self.events.content_revision(),
            pcm: pcm.to_vec(),
            _pending: self.pending.acquire(),
        });
        Ok(())
    }

    pub fn has_pending(&self) -> bool {
        self.pending.has_pending()
    }
    pub fn clear(&self) {
        self.events.advance_content_revision();
    }

    pub async fn finish(mut self) -> Result<(), Error> {
        self.tx.take();
        let result = timeout(DEADLINE, self.worker.as_mut().unwrap()).await;
        match result {
            Ok(done) => {
                self.worker.take();
                done.map_err(|_| Error::Engine)?
            }
            Err(_) => {
                self.cancel().await;
                Err(Error::Timeout)
            }
        }
    }

    pub async fn cancel(mut self) {
        self.clear();
        if let Some(handle) = self.worker.take() {
            handle.abort();
            let _ = handle.await;
        }
    }
}
impl Drop for Provider {
    fn drop(&mut self) {
        if let Some(handle) = self.worker.take() {
            self.clear();
            handle.abort();
        }
    }
}

async fn bounded<T>(f: impl Future<Output = Result<T, Error>>) -> Result<T, Error> {
    timeout(DEADLINE, f).await.map_err(|_| Error::Timeout)?
}

#[derive(Default)]
struct Segment {
    audio: Vec<u8>,
    voiced: usize,
    quiet: usize,
}
impl Segment {
    fn feed(&mut self, frame: &[u8], speech: bool) -> bool {
        self.audio.extend_from_slice(frame);
        if speech {
            self.voiced += 1;
            self.quiet = 0;
        } else if self.voiced == 0 {
            if self.audio.len() > PAD * FRAME {
                self.audio.drain(..FRAME);
            }
        } else {
            self.quiet += 1;
        }
        self.quiet >= END || self.audio.len() >= MAX * FRAME
    }
    fn take(&mut self) -> Option<Vec<u8>> {
        let mut segment = std::mem::take(self);
        if segment.voiced < 8 {
            return None;
        }
        segment
            .audio
            .truncate(segment.audio.len() - segment.quiet.saturating_sub(PAD) * FRAME);
        Some(segment.audio)
    }
}

async fn confirm(
    b: &mut impl Backend,
    seg: &mut Segment,
    events: &ProviderEventSender,
    revision: u64,
    id: &mut u64,
) -> Result<(), Error> {
    let Some(pcm) = seg.take() else { return Ok(()) };
    if revision != events.content_revision() {
        return Ok(());
    }
    let raw = bounded(b.recognize(&pcm)).await?;
    let s = raw.trim();
    if revision != events.content_revision()
        || s == "[BLANK_AUDIO]"
        || !s.chars().any(|c| c.is_ascii_alphanumeric())
    {
        return Ok(());
    }
    // English and Simplified Chinese can display an Arabic numeral verbatim.
    // Do not send numeric literals through a generative translation step.
    let literal = s.bytes().any(|c| c.is_ascii_digit())
        && s.bytes()
            .all(|c| c.is_ascii_digit() || b" .,:/+-%".contains(&c));
    let translation = if literal {
        s.to_owned()
    } else {
        bounded(b.translate(s)).await?
    };
    if revision != events.content_revision() {
        return Ok(());
    }
    if !literal
        && (s == translation.trim()
            || !translation
                .chars()
                .any(|c| ('\u{3400}'..='\u{9fff}').contains(&c)))
    {
        return Err(Error::Translation);
    }
    *id += 1;
    events
        .send_content(
            revision,
            Event::SubtitleConfirmedPair {
                utterance_id: *id,
                source_utterance_id: Some(*id),
                source: s.into(),
                language: Some("en".into()),
                translation,
            },
        )
        .map_err(|_| Error::Closed)
}

async fn run(
    mut b: impl Backend,
    mut input: mpsc::Receiver<Packet>,
    events: &ProviderEventSender,
) -> Result<(), Error> {
    let mut revision = events.content_revision();
    let mut seg = Segment::default();
    let mut partial = Vec::with_capacity(FRAME);
    let mut id = 0;
    while let Some(packet) = input.recv().await {
        if packet.revision != events.content_revision() {
            continue;
        }
        if packet.revision != revision {
            revision = packet.revision;
            partial.clear();
            seg = Segment::default();
            bounded(b.reset()).await?;
        }
        let mut data = packet.pcm.as_slice();
        while !data.is_empty() && revision == events.content_revision() {
            let n = data.len().min(FRAME - partial.len());
            partial.extend_from_slice(&data[..n]);
            data = &data[n..];
            if partial.len() == FRAME {
                let speech = bounded(b.voice(&partial)).await?;
                let ready = seg.feed(&partial, speech);
                partial.clear();
                if ready {
                    confirm(&mut b, &mut seg, events, revision, &mut id).await?;
                }
            }
        }
    }
    if revision == events.content_revision() {
        if !partial.is_empty() {
            partial.resize(FRAME, 0);
            seg.feed(&partial, bounded(b.voice(&partial)).await?);
        }
        confirm(&mut b, &mut seg, events, revision, &mut id).await?;
    }
    events
        .send(Event::SessionFinished)
        .map_err(|_| Error::Closed)
}

#[cfg(test)]
mod tests;
