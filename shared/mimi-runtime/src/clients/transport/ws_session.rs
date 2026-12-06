//! Shared WebSocket transport primitives for realtime and recognition clients:
//! framed PCM batching, bounded ping/pong probes, timed observed text sends,
//! and bounded task/sink teardown.

use base64::Engine as _;
use futures_util::SinkExt;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::time::Duration;
use tokio::net::TcpStream;
use tokio::sync::{Mutex, Notify};
use tokio::task::JoinHandle;
use tokio_tungstenite::tungstenite::Message;
use tokio_tungstenite::{MaybeTlsStream, WebSocketStream};

pub(crate) type WsSink =
    futures_util::stream::SplitSink<WebSocketStream<MaybeTlsStream<TcpStream>>, Message>;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum WsTransportError {
    NotConnected,
    TransportFailure,
    HealthCheckTimedOut,
}

macro_rules! impl_from_ws_transport_error {
    ($error_ty:ty) => {
        impl From<$crate::clients::transport::ws_session::WsTransportError> for $error_ty {
            fn from(error: $crate::clients::transport::ws_session::WsTransportError) -> Self {
                match error {
                    $crate::clients::transport::ws_session::WsTransportError::NotConnected => {
                        Self::NotConnected
                    }
                    $crate::clients::transport::ws_session::WsTransportError::TransportFailure => {
                        Self::TransportFailure
                    }
                    $crate::clients::transport::ws_session::WsTransportError::HealthCheckTimedOut => {
                        Self::HealthCheckTimedOut
                    }
                }
            }
        }
    };
}
pub(crate) use impl_from_ws_transport_error;

/// Encodes a PCM audio frame directly into a JSON string with a single
/// allocation, bypassing intermediate `serde_json::Map` / `Value` allocation
/// and escaping scans (standard Base64 `[A-Za-z0-9+/=]` needs no JSON escaping).
pub(crate) fn encode_base64_json_frame(prefix: &str, pcm_data: &[u8], suffix: &str) -> String {
    let encoded_len = pcm_data.len().div_ceil(3) * 4;
    let mut out = String::with_capacity(prefix.len() + encoded_len + suffix.len());
    out.push_str(prefix);
    base64::engine::general_purpose::STANDARD.encode_string(pcm_data, &mut out);
    out.push_str(suffix);
    out
}

/// Sends a WebSocket Ping and waits for the matching `pong_notify` within `timeout`.
pub(crate) async fn ping_sink(
    sink: &Mutex<Option<WsSink>>,
    pong_notify: &Notify,
    timeout: Duration,
) -> Result<(), WsTransportError> {
    let operation = async {
        let pong = pong_notify.notified();
        tokio::pin!(pong);
        pong.as_mut().enable();
        {
            let mut sink = sink.lock().await;
            let Some(sink) = sink.as_mut() else {
                return Err(WsTransportError::NotConnected);
            };
            sink.send(Message::Ping(tokio_tungstenite::tungstenite::Bytes::new()))
                .await
                .map_err(|_| WsTransportError::TransportFailure)?;
        }
        pong.await;
        Ok(())
    };
    tokio::time::timeout(timeout, operation)
        .await
        .map_err(|_| WsTransportError::HealthCheckTimedOut)?
}

/// Sends a WebSocket Ping only when `ready && !is_closing`.
pub(crate) async fn ping_ready_sink(
    ready: &AtomicBool,
    is_closing: &AtomicBool,
    sink: &Mutex<Option<WsSink>>,
    pong_notify: &Notify,
    timeout: Duration,
) -> Result<(), WsTransportError> {
    if !ready.load(Ordering::SeqCst) || is_closing.load(Ordering::SeqCst) {
        return Err(WsTransportError::NotConnected);
    }
    ping_sink(sink, pong_notify, timeout).await
}

/// Sends a UTF-8 JSON text frame with development-audio observation within `timeout`.
pub(crate) async fn send_observed_text(
    sink: &Mutex<Option<WsSink>>,
    text: String,
    timeout: Duration,
    sample_rate_hz: u32,
) -> Result<(), WsTransportError> {
    let mut sink = sink.lock().await;
    let Some(sink) = sink.as_mut() else {
        return Err(WsTransportError::NotConnected);
    };
    let evidence = crate::development_audio::begin_json(&text, sample_rate_hz);
    tokio::time::timeout(
        timeout,
        evidence.observe(sink.send(Message::Text(text.into()))),
    )
    .await
    .map_err(|_| WsTransportError::TransportFailure)?
    .map_err(|_| WsTransportError::TransportFailure)
}

/// Aborts any active receive task and closes the sink within `close_timeout`.
pub(crate) async fn close_task_and_sink(
    receive_task: &Mutex<Option<JoinHandle<()>>>,
    sink: &Mutex<Option<WsSink>>,
    close_timeout: Duration,
) {
    if let Some(task) = receive_task.lock().await.take() {
        task.abort();
    }
    let sink = sink.lock().await.take();
    if let Some(mut sink) = sink {
        let _ = tokio::time::timeout(close_timeout, sink.close()).await;
    }
}

/// Splits complete `frame_size`-byte chunks from `pending` and encodes each frame.
/// Preserves the failure semantics of existing clients: complete bytes are drained
/// even if encoding one frame fails.
pub(crate) fn take_complete_audio_frames<T, E>(
    pending: &mut Vec<u8>,
    frame_size: usize,
    mut encode: impl FnMut(&[u8]) -> Result<T, E>,
) -> Result<Vec<T>, E> {
    let complete_bytes = pending.len() / frame_size * frame_size;
    let result = pending[..complete_bytes]
        .chunks_exact(frame_size)
        .map(&mut encode)
        .collect::<Result<Vec<_>, _>>();
    pending.drain(..complete_bytes);
    result
}

/// Pads any remaining partial PCM bytes with zeros to `frame_size` and encodes them.
pub(crate) fn take_padded_audio_frame<T, E>(
    pending: &mut Vec<u8>,
    frame_size: usize,
    mut encode: impl FnMut(&[u8]) -> Result<T, E>,
) -> Result<Option<T>, E> {
    if pending.is_empty() {
        return Ok(None);
    }
    let mut frame = std::mem::take(pending);
    frame.resize(frame_size, 0);
    encode(&frame).map(Some)
}

/// Generation-guarded, timeout-bounded framed PCM send for JSON-text WebSocket clients.
pub(crate) struct FramedAudioSender<'a> {
    pub(crate) sink: &'a Mutex<Option<WsSink>>,
    pub(crate) audio_send_lock: &'a Mutex<()>,
    pub(crate) pending_audio: &'a Mutex<Vec<u8>>,
    pub(crate) ready: &'a AtomicBool,
    pub(crate) is_closing: &'a AtomicBool,
    pub(crate) generation: &'a AtomicU64,
    pub(crate) send_timeout: Duration,
    pub(crate) frame_size: usize,
    pub(crate) sample_rate_hz: u32,
}

impl FramedAudioSender<'_> {
    pub(crate) async fn send_pcm(
        &self,
        pcm_data: &[u8],
        encode: impl FnMut(&[u8]) -> Result<String, ()>,
    ) -> Result<(), WsTransportError> {
        if pcm_data.is_empty() {
            return Ok(());
        }
        tokio::time::timeout(self.send_timeout, self.send_pcm_inner(pcm_data, encode))
            .await
            .map_err(|_| WsTransportError::TransportFailure)?
    }

    async fn send_pcm_inner(
        &self,
        pcm_data: &[u8],
        mut encode: impl FnMut(&[u8]) -> Result<String, ()>,
    ) -> Result<(), WsTransportError> {
        if !self.ready.load(Ordering::SeqCst) || self.is_closing.load(Ordering::SeqCst) {
            return Err(WsTransportError::NotConnected);
        }
        let generation = self.generation.load(Ordering::SeqCst);
        let _send_guard = self.audio_send_lock.lock().await;
        if self.generation.load(Ordering::SeqCst) != generation
            || !self.ready.load(Ordering::SeqCst)
            || self.is_closing.load(Ordering::SeqCst)
        {
            return Err(WsTransportError::NotConnected);
        }
        let messages = {
            let mut pending = self.pending_audio.lock().await;
            pending.extend_from_slice(pcm_data);
            take_complete_audio_frames(&mut pending, self.frame_size, |frame| {
                encode(frame).map_err(|()| WsTransportError::TransportFailure)
            })?
        };
        for message in messages {
            if self.generation.load(Ordering::SeqCst) != generation
                || !self.ready.load(Ordering::SeqCst)
                || self.is_closing.load(Ordering::SeqCst)
            {
                return Err(WsTransportError::NotConnected);
            }
            send_observed_text(self.sink, message, self.send_timeout, self.sample_rate_hz).await?;
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn complete_and_padded_audio_frames_preserve_boundaries_and_error_draining() {
        let mut pending = vec![1u8, 2, 3, 4, 5, 6, 7];
        let frames =
            take_complete_audio_frames(&mut pending, 3, |f| Ok::<_, ()>(f.to_vec())).unwrap();
        assert_eq!(frames, vec![vec![1, 2, 3], vec![4, 5, 6]]);
        assert_eq!(pending, vec![7]);

        let padded = take_padded_audio_frame(&mut pending, 3, |f| Ok::<_, ()>(f.to_vec())).unwrap();
        assert_eq!(padded, Some(vec![7, 0, 0]));
        assert!(pending.is_empty());
        assert_eq!(
            take_padded_audio_frame(&mut pending, 3, |f| Ok::<_, ()>(f.to_vec())).unwrap(),
            None
        );

        let mut failing = vec![10u8, 20, 30, 40];
        let err = take_complete_audio_frames(&mut failing, 2, |_| Err::<Vec<u8>, _>("fail"));
        assert_eq!(err, Err("fail"));
        assert!(
            failing.is_empty(),
            "complete batch must drain even on encoder error"
        );
    }

    #[test]
    fn direct_base64_json_frame_matches_serde_value_byte_for_byte() {
        use crate::core::protocols::realtime::azure_openai_realtime::{
            AzureOpenAIRealtimeEndpoint, AzureOpenAIRealtimeRequestEncoder,
        };
        use crate::core::protocols::realtime::gemini_live::{
            GeminiLiveEndpoint, GeminiLiveRequestEncoder,
        };
        use crate::core::protocols::realtime::openai_realtime::{
            OpenAIRealtimeEndpoint, OpenAIRealtimeRequestEncoder,
        };
        use crate::core::protocols::realtime::xai_realtime::{
            XAIRealtimeEndpoint, XAIRealtimeRequestEncoder,
        };

        let oa_pcm: Vec<u8> = (0..OpenAIRealtimeEndpoint::AUDIO_FRAME_BYTE_COUNT)
            .map(|i| (i % 251) as u8)
            .collect();
        assert_eq!(
            encode_base64_json_frame(
                "{\"audio\":\"",
                &oa_pcm,
                "\",\"type\":\"session.input_audio_buffer.append\"}",
            ),
            OpenAIRealtimeRequestEncoder::audio_append(&oa_pcm)
                .unwrap()
                .to_string()
        );

        let az_pcm: Vec<u8> = (0..AzureOpenAIRealtimeEndpoint::AUDIO_FRAME_BYTE_COUNT)
            .map(|i| (i % 241) as u8)
            .collect();
        assert_eq!(
            encode_base64_json_frame(
                "{\"audio\":\"",
                &az_pcm,
                "\",\"type\":\"session.input_audio_buffer.append\"}",
            ),
            AzureOpenAIRealtimeRequestEncoder::audio_append(&az_pcm)
                .unwrap()
                .to_string()
        );

        let xai_pcm: Vec<u8> = (0..XAIRealtimeEndpoint::AUDIO_FRAME_BYTE_COUNT)
            .map(|i| (i % 239) as u8)
            .collect();
        assert_eq!(
            encode_base64_json_frame(
                "{\"audio\":\"",
                &xai_pcm,
                "\",\"type\":\"input_audio_buffer.append\"}",
            ),
            XAIRealtimeRequestEncoder::audio_append(&xai_pcm)
                .unwrap()
                .to_string()
        );

        let gm_pcm: Vec<u8> = (0..GeminiLiveEndpoint::AUDIO_FRAME_BYTE_COUNT)
            .map(|i| (i % 233) as u8)
            .collect();
        assert_eq!(
            encode_base64_json_frame(
                "{\"realtimeInput\":{\"audio\":{\"data\":\"",
                &gm_pcm,
                "\",\"mimeType\":\"audio/pcm;rate=16000\"}}}",
            ),
            GeminiLiveRequestEncoder::audio(&gm_pcm)
                .unwrap()
                .to_string()
        );
    }
}
