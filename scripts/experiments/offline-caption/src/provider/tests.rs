use super::*;
use std::sync::{
    atomic::{AtomicUsize, Ordering},
    Arc,
};
use tokio::sync::Notify;

#[derive(Default)]
struct Fake {
    resets: Arc<AtomicUsize>,
    pause: Option<Arc<(Notify, Notify)>>,
    invalid: bool,
    numeric: bool,
}
impl Backend for Fake {
    async fn reset(&mut self) -> Result<(), Error> {
        self.resets.fetch_add(1, Ordering::SeqCst);
        Ok(())
    }
    async fn voice(&mut self, frame: &[u8]) -> Result<bool, Error> {
        assert_eq!(frame.len(), FRAME);
        Ok(frame[0] == 1)
    }
    async fn recognize(&mut self, pcm: &[u8]) -> Result<String, Error> {
        assert!((8 * FRAME..=MAX * FRAME).contains(&pcm.len()));
        Ok(if self.numeric { "2026." } else { "Demo" }.into())
    }
    async fn translate(&mut self, _: &str) -> Result<String, Error> {
        assert!(!self.numeric, "a numeric literal must stay unchanged");
        if let Some(gate) = self.pause.take() {
            gate.0.notify_one();
            gate.1.notified().await;
        }
        Ok(if self.invalid { "Demo" } else { "测试" }.into())
    }
}

const SYS: AudioSource = AudioSource::System;
fn open(b: Fake) -> (Provider, ProviderEventReceiver) {
    Provider::start(SYS, b, |id| id == PROFILE).unwrap()
}
fn send(p: &Provider, voiced: usize, silent: usize) {
    for kind in [vec![1; voiced * FRAME], vec![0; silent * FRAME]] {
        for chunk in kind.chunks(3034) {
            p.push(SYS, chunk).unwrap();
        }
    }
}
fn next(rx: &mut ProviderEventReceiver) -> Event {
    rx.try_recv_with_revision().unwrap().event
}

#[tokio::test]
async fn declined_profile_is_not_activated() {
    assert!(matches!(
        Provider::start(SYS, Fake::default(), |_| false),
        Err(Error::Selection)
    ));
}

#[tokio::test]
async fn bounded_pcm_and_source_isolation() {
    let (p, _) = open(Fake::default());
    for bytes in [0, 1, 3199, 3202] {
        assert!(matches!(p.push(SYS, &vec![0; bytes]), Err(Error::Input)));
    }
    assert!(matches!(
        p.push(AudioSource::Microphone, &[1, 1]),
        Err(Error::Input)
    ));
    for _ in 0..QUEUE {
        p.push(SYS, &[0, 0]).unwrap();
    }
    assert!(matches!(p.push(SYS, &[0, 0]), Err(Error::Full)));
    assert!(p.has_pending());
    let gate = p.pending.clone();
    p.cancel().await;
    assert!(!gate.has_pending());
}

#[tokio::test]
async fn silence_and_a_brief_click_produce_no_content() {
    let (p, mut rx) = open(Fake::default());
    send(&p, 0, 22);
    send(&p, 7, END);
    p.finish().await.unwrap();
    assert!(matches!(next(&mut rx), Event::SessionCreated));
    assert!(matches!(next(&mut rx), Event::SessionFinished));
    assert!(rx.try_recv_with_revision().is_err());
}

#[tokio::test]
async fn repeated_utterances_and_partial_tail_are_distinct() {
    let (p, mut rx) = open(Fake::default());
    send(&p, 8, END);
    send(&p, 7, 0);
    p.push(SYS, &[1, 1]).unwrap();
    p.finish().await.unwrap();
    assert!(matches!(next(&mut rx), Event::SessionCreated));
    for expected in [1, 2] {
        assert!(matches!(next(&mut rx), Event::SubtitleConfirmedPair {
            utterance_id, source_utterance_id:Some(source_id), language:Some(lang), ..
        } if utterance_id == expected && source_id == expected && lang == "en"));
    }
    assert!(matches!(next(&mut rx), Event::SessionFinished));
}

#[tokio::test]
async fn clear_during_translation_drops_old_final_and_resets_state() {
    let gate = Arc::new((Notify::new(), Notify::new()));
    let resets = Arc::new(AtomicUsize::new(0));
    let (p, mut rx) = open(Fake {
        resets: resets.clone(),
        pause: Some(gate.clone()),
        ..Default::default()
    });
    send(&p, 8, END);
    timeout(Duration::from_secs(1), gate.0.notified())
        .await
        .unwrap();
    send(&p, 8, END);
    p.clear();
    gate.1.notify_one();
    send(&p, 8, 0);
    p.finish().await.unwrap();
    assert_eq!(resets.load(Ordering::SeqCst), 1);
    assert!(matches!(next(&mut rx), Event::SessionCreated));
    assert!(matches!(
        next(&mut rx),
        Event::SubtitleConfirmedPair {
            utterance_id: 1,
            ..
        }
    ));
    assert!(matches!(next(&mut rx), Event::SessionFinished));
}

#[tokio::test]
async fn cancel_during_translation_does_not_emit_a_late_pair() {
    let gate = Arc::new((Notify::new(), Notify::new()));
    let (p, mut rx) = open(Fake {
        pause: Some(gate.clone()),
        ..Default::default()
    });
    send(&p, 8, END);
    timeout(Duration::from_secs(1), gate.0.notified())
        .await
        .unwrap();
    p.cancel().await;
    gate.1.notify_one();
    assert!(matches!(next(&mut rx), Event::SessionCreated));
    assert!(rx.try_recv_with_revision().is_err());
}

#[tokio::test]
async fn bad_translation_fails_without_echoing_source() {
    let (p, mut rx) = open(Fake {
        invalid: true,
        ..Default::default()
    });
    send(&p, 8, 0);
    assert!(matches!(p.finish().await, Err(Error::Translation)));
    assert!(matches!(next(&mut rx), Event::SessionCreated));
    assert!(
        matches!(next(&mut rx), Event::Error { code, message } if code=="offline_caption_failed" && !message.contains("Demo"))
    );
    assert!(rx.try_recv_with_revision().is_err());
}

#[test]
fn long_speech_is_cut_and_trailing_silence_is_bounded() {
    let mut s = Segment::default();
    for i in 1..=MAX {
        assert_eq!(s.feed(&[1; FRAME], true), i == MAX);
    }
    assert_eq!(s.take().unwrap().len(), MAX * FRAME);
    for _ in 0..100 {
        assert!(!s.feed(&[0; FRAME], false));
    }
    for _ in 0..8 {
        assert!(!s.feed(&[1; FRAME], true));
    }
    for i in 1..=END {
        assert_eq!(s.feed(&[0; FRAME], false), i == END);
    }
    assert_eq!(s.take().unwrap().len(), (2 * PAD + 8) * FRAME);
}

#[tokio::test]
async fn numeric_literal_survives_the_session_reducer() {
    use mimi_runtime::core::lifecycle::session::TranslationSessionController;
    let (p, mut rx) = open(Fake {
        numeric: true,
        ..Default::default()
    });
    send(&p, 8, 0);
    p.finish().await.unwrap();
    let mut controller = TranslationSessionController::default();
    controller.begin_session();
    controller.did_connect();
    assert!(matches!(next(&mut rx), Event::SessionCreated));
    let item = rx.try_recv_with_revision().unwrap();
    assert!(
        matches!(&item.event, Event::SubtitleConfirmedPair {source,translation,..}
        if source=="2026." && source==translation)
    );
    assert!(item.apply_to(&mut controller, SYS).confirmed_pair.is_some());
    assert!(matches!(next(&mut rx), Event::SessionFinished));
}
