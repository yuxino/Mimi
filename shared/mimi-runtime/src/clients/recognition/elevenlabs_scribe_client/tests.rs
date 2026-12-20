use super::*;
use crate::clients::transport::provider_events::{provider_event_channel, ProviderEventReceiver};
use crate::core::services::network_proxy::{ProxyConfig, ProxyMode};
use serde_json::{json, Value};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;
use tokio_tungstenite::accept_hdr_async;
use tokio_tungstenite::tungstenite::handshake::server::{Request, Response};

type Server = WebSocketStream<TcpStream>;

async fn fixture() -> (ElevenLabsScribeClient, ProviderEventReceiver, TcpListener) {
    fixture_with_source(SourceLanguage::English).await
}

async fn fixture_with_source(
    source: SourceLanguage,
) -> (ElevenLabsScribeClient, ProviderEventReceiver, TcpListener) {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let mut client = ElevenLabsScribeClient::new("synthetic-key", source).unwrap();
    client.set_loopback_for_test(listener.local_addr().unwrap());
    client
        .set_network(
            ProviderNetwork::resolve(&ProxyConfig {
                mode: ProxyMode::Direct,
                url: None,
            })
            .unwrap(),
        )
        .unwrap();
    let (events, receiver) = provider_event_channel();
    client.set_event_sender(events).await;
    (client, receiver, listener)
}

#[allow(clippy::result_large_err)] // Tungstenite requires this callback signature.
async fn accept(listener: &TcpListener) -> (Server, Request) {
    let (stream, _) = listener.accept().await.unwrap();
    let request_slot = Arc::new(std::sync::Mutex::new(None));
    let slot = request_slot.clone();
    let socket = accept_hdr_async(stream, move |request: &Request, response: Response| {
        *slot.lock().unwrap() = Some(request.clone());
        Ok(response)
    })
    .await
    .unwrap();
    let request = request_slot.lock().unwrap().clone().unwrap();
    (socket, request)
}

async fn send(socket: &mut Server, event: Value) {
    socket
        .send(Message::Text(event.to_string().into()))
        .await
        .unwrap();
}

fn started() -> Value {
    json!({
        "message_type":"session_started",
        "session_id":"synthetic",
        "config":{
            "model_id":"scribe_v3_live",
            "audio_format":"pcm_16000",
            "sample_rate":16000,
            "language_code":null,
            "vad_silence_threshold_secs":0.5,
            "vad_commit_strategy": true
        }
    })
}

async fn next_content(receiver: &mut ProviderEventReceiver) -> LiveTranslateServerEvent {
    tokio::time::timeout(Duration::from_secs(2), async {
        loop {
            let event = receiver.recv_with_revision().await.unwrap();
            if event.is_content() {
                return event.event;
            }
        }
    })
    .await
    .unwrap()
}

#[tokio::test]
async fn handshake_sends_bearer_and_encoded_query_then_waits_for_session_started() {
    let (client, _receiver, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let (mut socket, request) = accept(&listener).await;
        let uri = request.uri().to_string();
        assert!(
            uri.contains("model=elevenlabs%2Fscribe-v3-live")
                || uri.contains("model=elevenlabs/scribe-v3-live")
        );
        assert!(uri.contains("audio_format=pcm_16000"));
        assert!(uri.contains("commit_strategy=vad"));
        assert!(uri.contains("vad_silence_threshold_secs=0.5"));
        assert!(uri.contains("language_code=en"));
        assert_eq!(
            request.headers().get("Authorization").unwrap(),
            "Bearer synthetic-key"
        );
        assert!(request.headers().get("xi-api-key").is_none());
        tokio::time::sleep(Duration::from_millis(30)).await;
        send(&mut socket, started()).await;
        socket
    });
    client.connect("task").await.unwrap();
    let _socket = server.await.unwrap();
    client.disconnect().await;
}

#[tokio::test]
async fn probe_closes_immediately_after_session_started_without_audio() {
    let (client, _receiver, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        let next = tokio::time::timeout(Duration::from_millis(300), socket.next()).await;
        assert!(matches!(next, Ok(Some(Ok(Message::Close(_))))));
    });
    client.connect_for_probe("probe").await.unwrap();
    server.await.unwrap();
}

#[tokio::test]
async fn missing_ready_and_wrong_model_fail_without_leaking_tasks() {
    let (client, _receiver, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(
            &mut socket,
            json!({"message_type":"session_started","config":{"model_id":"other","sample_rate":16000,"audio_format":"pcm_16000"}}),
        )
        .await;
    });
    let error = client.connect("task").await.unwrap_err();
    assert_eq!(error, ElevenLabsScribeClientError::InvalidProtocol);
    server.await.unwrap();
    client.disconnect().await;
}

#[tokio::test]
async fn partial_rewrite_and_adjacent_identical_finals_keep_unique_ids() {
    let (client, mut receiver, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        send(
            &mut socket,
            json!({"message_type":"partial_transcript","text":"A"}),
        )
        .await;
        send(
            &mut socket,
            json!({"message_type":"partial_transcript","text":"AB"}),
        )
        .await;
        send(
            &mut socket,
            json!({"message_type":"partial_transcript","text":"AC"}),
        )
        .await;
        send(
            &mut socket,
            json!({"message_type":"partial_transcript","text":"AC"}),
        )
        .await;
        send(
            &mut socket,
            json!({"message_type":"partial_transcript","text":""}),
        )
        .await;
        send(
            &mut socket,
            json!({"message_type":"committed_transcript","text":"AC"}),
        )
        .await;
        send(
            &mut socket,
            json!({"message_type":"committed_transcript_with_timestamps","text":"AC"}),
        )
        .await;
        send(
            &mut socket,
            json!({"message_type":"committed_transcript","text":"AC"}),
        )
        .await;
        tokio::time::sleep(Duration::from_millis(200)).await;
    });
    client.connect("task").await.unwrap();
    let mut finals = Vec::new();
    let deadline = tokio::time::Instant::now() + Duration::from_secs(2);
    while finals.len() < 2 && tokio::time::Instant::now() < deadline {
        match tokio::time::timeout(Duration::from_millis(200), next_content(&mut receiver)).await {
            Ok(LiveTranslateServerEvent::SourceUtteranceDraft {
                utterance_id, text, ..
            }) => {
                assert_eq!(utterance_id, 1);
                assert!(["A", "AB", "AC"].contains(&text.as_str()));
            }
            Ok(LiveTranslateServerEvent::SourceUtteranceFinal {
                utterance_id, text, ..
            }) => finals.push((utterance_id, text)),
            Ok(other) => panic!("unexpected {other:?}"),
            Err(_) => {}
        }
    }
    assert_eq!(finals, vec![(1, "AC".into()), (2, "AC".into())]);
    server.await.unwrap();
    client.disconnect().await;
}

#[tokio::test]
async fn frames_are_json_pcm_without_wav_headers() {
    let (client, _receiver, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        let mut collected = Vec::new();
        while collected.len() < elevenlabs_scribe::FRAME_BYTES {
            match socket.next().await {
                Some(Ok(Message::Text(text))) => {
                    let value: Value = serde_json::from_str(&text).unwrap();
                    assert_eq!(value["message_type"], "input_audio_chunk");
                    assert_eq!(value["sample_rate"], 16000);
                    assert_eq!(value["commit"], false);
                    let pcm = base64::Engine::decode(
                        &base64::engine::general_purpose::STANDARD,
                        value["audio_base_64"].as_str().unwrap(),
                    )
                    .unwrap();
                    collected.extend(pcm);
                }
                Some(Ok(Message::Ping(_) | Message::Pong(_))) => {}
                other => panic!("unexpected {other:?}"),
            }
        }
        collected
    });
    client.connect("task").await.unwrap();
    let mut pcm = vec![0_u8; 1000];
    pcm.extend(vec![9_u8; elevenlabs_scribe::FRAME_BYTES]);
    client.send_audio(&pcm[..800]).await.unwrap();
    client.send_audio(&pcm[800..]).await.unwrap();
    let collected = server.await.unwrap();
    assert_eq!(&collected[..1000], &pcm[..1000]);
    client.disconnect().await;
}

#[tokio::test]
async fn stop_sends_one_commit_and_keeps_the_returned_final() {
    let (client, mut receiver, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        let mut commits = 0;
        loop {
            match socket.next().await {
                Some(Ok(Message::Text(text))) => {
                    let value: Value = serde_json::from_str(&text).unwrap();
                    if value["commit"] == true {
                        commits += 1;
                        tokio::time::sleep(Duration::from_millis(80)).await;
                        send(
                            &mut socket,
                            json!({"message_type":"committed_transcript","text":"tail"}),
                        )
                        .await;
                    }
                }
                Some(Ok(Message::Close(_))) | None => break,
                _ => {}
            }
        }
        commits
    });
    client.connect("task").await.unwrap();
    client
        .send_audio(&vec![3_u8; elevenlabs_scribe::FRAME_BYTES])
        .await
        .unwrap();
    client.finish(Duration::from_millis(800)).await;
    match next_content(&mut receiver).await {
        LiveTranslateServerEvent::SourceUtteranceFinal { text, .. } => {
            assert_eq!(text, "tail")
        }
        other => panic!("unexpected {other:?}"),
    }
    assert_eq!(server.await.unwrap(), 1);
}

// Consume the upgrade request before sending the error. Closing a socket
// with unread request bytes can race the HTTP response with a TCP reset.
async fn reject_upgrade(listener: TcpListener, status: u16, retry_after: Option<&str>) {
    let (mut stream, _) = listener.accept().await.unwrap();
    let mut request = Vec::new();
    loop {
        let mut buf = [0u8; 1024];
        let n = stream.read(&mut buf).await.unwrap();
        assert!(n > 0, "client closed before sending the handshake");
        request.extend_from_slice(&buf[..n]);
        assert!(request.len() < 16384);
        if request.windows(4).any(|window| window == b"\r\n\r\n") {
            break;
        }
    }
    let header = retry_after
        .map(|value| format!("Retry-After: {value}\r\n"))
        .unwrap_or_default();
    let response =
        format!("HTTP/1.1 {status} X\r\n{header}Content-Length: 0\r\nConnection: close\r\n\r\n");
    stream.write_all(response.as_bytes()).await.unwrap();
    stream.flush().await.unwrap();
    let mut drain = [0u8; 64];
    let _ = tokio::time::timeout(Duration::from_secs(2), stream.read(&mut drain)).await;
}

#[tokio::test]
async fn handshake_status_codes_are_preserved() {
    for (status, expected) in [
        (400, ElevenLabsScribeClientError::InvalidProtocol),
        (404, ElevenLabsScribeClientError::InvalidProtocol),
        (503, ElevenLabsScribeClientError::Unreachable),
        (401, ElevenLabsScribeClientError::AuthenticationFailed),
        (402, ElevenLabsScribeClientError::QuotaExhausted),
        (403, ElevenLabsScribeClientError::PermissionDenied),
        (429, ElevenLabsScribeClientError::RateLimited),
    ] {
        let (client, _receiver, listener) = fixture().await;
        let server = tokio::spawn(reject_upgrade(listener, status, None));
        let error = client.connect("task").await.unwrap_err();
        assert_eq!(error, expected, "status {status}");
        server.await.unwrap();
    }
}

#[tokio::test]
async fn retry_after_longer_than_shared_cooldown_disables_automatic_retry() {
    for (after, expected) in [
        ("15", ElevenLabsScribeClientError::RateLimited),
        ("120", ElevenLabsScribeClientError::RetryLater),
        (
            "Wed, 21 Oct 2037 07:28:00 GMT",
            ElevenLabsScribeClientError::RetryLater,
        ),
    ] {
        let (client, _rx, listener) = fixture().await;
        let server = tokio::spawn(reject_upgrade(listener, 429, Some(after)));
        assert_eq!(client.connect("task").await.unwrap_err(), expected);
        server.await.unwrap();
    }
}

#[tokio::test]
async fn native_error_events_map_without_retrying_user_action_failures() {
    let (client, mut receiver, listener) = fixture().await;
    let (ready_tx, ready_rx) = tokio::sync::oneshot::channel();
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        let _ = ready_rx.await;
        send(
            &mut socket,
            json!({"message_type":"quota_exceeded","message":"do-not-leak"}),
        )
        .await;
        assert!(matches!(socket.next().await, Some(Ok(Message::Close(_)))));
    });
    client.connect("task").await.unwrap();
    let _ = ready_tx.send(());
    assert!(matches!(
        receiver.recv().await,
        Some(LiveTranslateServerEvent::SessionCreated)
    ));
    let event = tokio::time::timeout(Duration::from_secs(2), receiver.recv())
        .await
        .unwrap();
    assert!(
        matches!(event, Some(LiveTranslateServerEvent::Error{code,message}) if code=="openrouter_scribe_quota_exhausted" && code==message)
    );
    tokio::time::timeout(Duration::from_secs(2), server)
        .await
        .unwrap()
        .unwrap();
    assert!(receiver.try_recv().is_err());
    assert_eq!(
        client.failure(),
        ElevenLabsScribeClientError::QuotaExhausted
    );
    client.disconnect().await;
}

#[test]
fn active_pcm_allows_bounded_idle_recovery_but_stalled_capture_does_not() {
    let client = ElevenLabsScribeClient::new("synthetic", SourceLanguage::Automatic).unwrap();
    *client.inner.last_pcm.lock().unwrap() = Some(Instant::now());
    assert_eq!(
        client.stream_failure(ScribeErrorKind::IdleTimeout),
        ElevenLabsScribeClientError::Unreachable
    );
    *client.inner.last_pcm.lock().unwrap() = Some(Instant::now() - Duration::from_secs(30));
    assert_eq!(
        client.stream_failure(ScribeErrorKind::IdleTimeout),
        ElevenLabsScribeClientError::SessionRejected
    );
}

#[tokio::test]
async fn close_reasons_survive_the_client_without_echoing_provider_details() {
    use ElevenLabsScribeClientError as Failure;
    for (code, reason, expected) in [
        (1000, "provider_closed", Failure::Unreachable),
        (1000, "idle_timeout", Failure::SessionRejected),
        (1008, "unknown policy", Failure::SessionRejected),
        (1000, "max_session_duration", Failure::Unreachable),
        (1008, "reservation_expired", Failure::Unreachable),
        (1008, "access_revoked", Failure::PermissionDenied),
        (1008, "budget_exhausted", Failure::QuotaExhausted),
        (1008, "rate_limited", Failure::RateLimited),
        (1008, "client_frame_rejected", Failure::InvalidProtocol),
        (1011, "private details", Failure::Unreachable),
        (1012, "restart", Failure::Unreachable),
    ] {
        let (client, mut rx, listener) = fixture().await;
        let (tx, wait) = tokio::sync::oneshot::channel();
        let server = tokio::spawn(async move {
            let (mut socket, _) = accept(&listener).await;
            send(&mut socket, started()).await;
            wait.await.unwrap();
            socket
                .close(Some(CloseFrame {
                    code: code.into(),
                    reason: reason.into(),
                }))
                .await
                .unwrap();
        });
        client.connect("task").await.unwrap();
        tx.send(()).unwrap();
        assert!(matches!(
            rx.recv().await,
            Some(LiveTranslateServerEvent::SessionCreated)
        ));
        let event = tokio::time::timeout(Duration::from_secs(2), rx.recv())
            .await
            .unwrap();
        assert!(
            matches!(event, Some(LiveTranslateServerEvent::Error{code,message}) if code==expected.to_string() && code==message)
        );
        server.await.unwrap();
        client.disconnect().await;
        assert!(rx.try_recv().is_err());
    }
}

#[tokio::test]
async fn successive_rotations_deliver_audio_and_preserve_utterance_ids() {
    use base64::Engine;
    use elevenlabs_scribe::{FRAME_BYTES, ROTATION_PREPARE_MS};
    let (client, mut receiver, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let mut tasks = Vec::new();
        for index in 1..=3u8 {
            let (mut socket, _) = accept(&listener).await;
            send(&mut socket, started()).await;
            tasks.push(tokio::spawn(async move {
                let Message::Text(text) = socket.next().await.unwrap().unwrap() else {
                    panic!("expected audio")
                };
                let frame: Value = serde_json::from_str(&text).unwrap();
                assert_eq!(frame["commit"], false);
                let pcm = base64::engine::general_purpose::STANDARD
                    .decode(frame["audio_base_64"].as_str().unwrap())
                    .unwrap();
                assert_eq!(pcm, vec![index; FRAME_BYTES]);
                send(
                    &mut socket,
                    json!({"message_type":"committed_transcript","text":"same"}),
                )
                .await;
                assert!(matches!(socket.next().await, Some(Ok(Message::Close(_)))));
            }));
        }
        for task in tasks {
            task.await.unwrap();
        }
    });
    client.connect("task").await.unwrap();
    assert!(matches!(
        receiver.recv().await,
        Some(LiveTranslateServerEvent::SessionCreated)
    ));
    for index in 1..=3u8 {
        if index > 1 {
            // Keep half of the new frame in the framer across the cut.
            client
                .send_audio(&vec![index; FRAME_BYTES / 2])
                .await
                .unwrap();
            let previous = client.inner.generation.load(Ordering::SeqCst);
            client.advance_clock_for_test(ROTATION_PREPARE_MS);
            tokio::time::timeout(Duration::from_secs(12), async {
                while client.current(previous) {
                    tokio::time::sleep(Duration::from_millis(10)).await;
                }
            })
            .await
            .unwrap();
        }
        client
            .send_audio(&vec![
                index;
                if index == 1 {
                    FRAME_BYTES
                } else {
                    FRAME_BYTES / 2
                }
            ])
            .await
            .unwrap();
        let event = tokio::time::timeout(Duration::from_secs(2), receiver.recv())
            .await
            .unwrap();
        assert!(
            matches!(event,Some(LiveTranslateServerEvent::SourceUtteranceFinal{utterance_id,..}) if utterance_id==u64::from(index))
        );
    }
    client.finish(Duration::from_secs(1)).await;
    client.finish(Duration::from_secs(1)).await;
    assert!(matches!(
        receiver.recv().await,
        Some(LiveTranslateServerEvent::SessionFinished)
    ));
    assert!(receiver.try_recv().is_err());
    tokio::time::timeout(Duration::from_secs(2), server)
        .await
        .unwrap()
        .unwrap();
}

#[tokio::test]
async fn stop_cancels_a_billable_candidate_waiting_for_ready() {
    let (client, _rx, listener) = fixture().await;
    let (accepted, wait) = tokio::sync::oneshot::channel();
    let server = tokio::spawn(async move {
        let (mut active, _) = accept(&listener).await;
        send(&mut active, started()).await;
        let (mut candidate, _) = accept(&listener).await;
        accepted.send(()).unwrap();
        assert!(matches!(active.next().await, Some(Ok(Message::Close(_)))));
        assert!(matches!(
            candidate.next().await,
            None | Some(Err(_)) | Some(Ok(Message::Close(_)))
        ));
    });
    client.connect("task").await.unwrap();
    client.advance_clock_for_test(elevenlabs_scribe::ROTATION_PREPARE_MS);
    tokio::time::timeout(Duration::from_secs(12), wait)
        .await
        .unwrap()
        .unwrap();
    client.finish(Duration::from_millis(200)).await;
    tokio::time::timeout(Duration::from_secs(2), server)
        .await
        .unwrap()
        .unwrap();
    assert!(client.inner.sink.lock().await.is_none());
    assert!(client.inner.rotation.lock().unwrap().is_none());
}

#[tokio::test]
async fn dropping_the_last_client_closes_the_session_without_waiting_for_idle_timeout() {
    let (client, _rx, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        assert!(matches!(socket.next().await, Some(Ok(Message::Close(_)))));
    });
    client.connect("task").await.unwrap();
    let handle = client.clone();
    let weak = Arc::downgrade(&client.inner);
    drop(client);
    assert!(handle.inner.ready.load(Ordering::SeqCst));
    drop(handle);
    tokio::time::timeout(Duration::from_secs(2), server)
        .await
        .unwrap()
        .unwrap();
    tokio::time::timeout(Duration::from_secs(2), async {
        while weak.upgrade().is_some() {
            tokio::task::yield_now().await;
        }
    })
    .await
    .unwrap();
}

#[tokio::test]
async fn cancelled_finish_cannot_leave_a_paid_session_open() {
    let (client, _rx, listener) = fixture().await;
    let (committed, wait) = tokio::sync::oneshot::channel();
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        assert!(matches!(socket.next().await, Some(Ok(Message::Text(_)))));
        committed.send(()).unwrap();
        assert!(matches!(
            socket.next().await,
            None | Some(Err(_)) | Some(Ok(Message::Close(_)))
        ));
    });
    client.connect("task").await.unwrap();
    client.send_audio(&[1; 512]).await.unwrap();
    let caller = client.clone();
    let finish = tokio::spawn(async move {
        caller.finish(Duration::from_secs(5)).await;
    });
    tokio::time::timeout(Duration::from_secs(2), wait)
        .await
        .unwrap()
        .unwrap();
    finish.abort();
    assert!(finish.await.unwrap_err().is_cancelled());
    tokio::time::timeout(Duration::from_secs(2), server)
        .await
        .unwrap()
        .unwrap();
    assert!(client.inner.sink.lock().await.is_none());
    assert!(!client.inner.ready.load(Ordering::SeqCst));
}

#[tokio::test]
async fn aborted_start_and_silent_stop_release_the_socket() {
    let (client, _rx, listener) = fixture().await;
    let pending = client.clone();
    let connect = tokio::spawn(async move { pending.connect_for_probe("probe").await });
    let (mut first, _) = accept(&listener).await;
    connect.abort();
    assert!(connect.await.unwrap_err().is_cancelled());
    let closed = tokio::time::timeout(Duration::from_secs(1), first.next())
        .await
        .unwrap();
    assert!(!matches!(closed, Some(Ok(Message::Text(_)))));
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        assert!(matches!(socket.next().await, Some(Ok(Message::Close(_)))));
    });
    client.connect("task").await.unwrap();
    assert!(client.inner.rotation.lock().unwrap().is_some());
    client.send_audio(&[0; 200]).await.unwrap();
    client.finish(Duration::from_millis(100)).await;
    assert_eq!(
        client.send_audio(&[0; 2]).await,
        Err(ElevenLabsScribeClientError::NotConnected)
    );
    tokio::time::timeout(Duration::from_secs(2), server)
        .await
        .unwrap()
        .unwrap();
}

#[tokio::test]
async fn forced_rotation_drains_old_sentence_before_replacement_content() {
    let (client, mut rx, listener) = fixture().await;
    let (cut, wait) = tokio::sync::oneshot::channel();
    let server = tokio::spawn(async move {
        let (mut old, _) = accept(&listener).await;
        send(&mut old, started()).await;
        assert!(matches!(old.next().await, Some(Ok(Message::Text(_)))));
        send(
            &mut old,
            json!({"message_type":"partial_transcript","text":"old"}),
        )
        .await;
        let (mut next, _) = accept(&listener).await;
        send(&mut next, started()).await;
        let Some(Ok(Message::Text(text))) = old.next().await else {
            panic!("expected commit")
        };
        assert_eq!(
            serde_json::from_str::<Value>(&text).unwrap()["commit"],
            true
        );
        cut.send(()).unwrap();
        // The second writer must not wait on the old reader to send PCM.
        assert!(matches!(next.next().await, Some(Ok(Message::Text(_)))));
        send(
            &mut next,
            json!({"message_type":"committed_transcript","text":"second"}),
        )
        .await;
        send(
            &mut old,
            json!({"message_type":"committed_transcript","text":"first"}),
        )
        .await;
        assert!(matches!(old.next().await, Some(Ok(Message::Close(_)))));
        assert!(matches!(next.next().await, Some(Ok(Message::Close(_)))));
    });
    client.connect("task").await.unwrap();
    client.send_audio(&[1; 6400]).await.unwrap();
    assert!(matches!(
        next_content(&mut rx).await,
        LiveTranslateServerEvent::SourceUtteranceDraft { .. }
    ));
    client.advance_clock_for_test(elevenlabs_scribe::ROTATION_FORCE_PREPARE_MS);
    tokio::time::timeout(Duration::from_secs(15), wait)
        .await
        .unwrap()
        .unwrap();
    client.send_audio(&[2; 6400]).await.unwrap();
    for (id, expected) in [(1, "first"), (2, "second")] {
        let event = next_content(&mut rx).await;
        assert!(
            matches!(event,LiveTranslateServerEvent::SourceUtteranceFinal{utterance_id,text,..} if utterance_id==id && text==expected)
        );
    }
    client.disconnect().await;
    tokio::time::timeout(Duration::from_secs(2), server)
        .await
        .unwrap()
        .unwrap();
}

#[tokio::test]
async fn rejected_candidate_preserves_old_stream_until_release_then_surfaces_quota() {
    let (client, mut rx, listener) = fixture().await;
    let (rejected, wait) = tokio::sync::oneshot::channel();
    let server = tokio::spawn(async move {
        let (mut old, _) = accept(&listener).await;
        send(&mut old, started()).await;
        let (mut candidate, _) = accept(&listener).await;
        send(
            &mut candidate,
            json!({"message_type":"quota_exceeded","error":"private"}),
        )
        .await;
        assert!(matches!(
            candidate.next().await,
            None | Some(Err(_)) | Some(Ok(Message::Close(_)))
        ));
        rejected.send(()).unwrap();
        assert!(matches!(old.next().await, Some(Ok(Message::Text(_)))));
        send(
            &mut old,
            json!({"message_type":"committed_transcript","text":"kept"}),
        )
        .await;
        assert!(matches!(old.next().await, Some(Ok(Message::Close(_)))));
        assert!(
            tokio::time::timeout(Duration::from_millis(100), listener.accept())
                .await
                .is_err()
        );
    });
    client.connect("task").await.unwrap();
    client.advance_clock_for_test(elevenlabs_scribe::ROTATION_PREPARE_MS);
    tokio::time::timeout(Duration::from_secs(12), wait)
        .await
        .unwrap()
        .unwrap();
    client.send_audio(&[3; 6400]).await.unwrap();
    assert!(matches!(
        next_content(&mut rx).await,
        LiveTranslateServerEvent::SourceUtteranceFinal {
            utterance_id: 1,
            ..
        }
    ));
    client.advance_clock_for_test(
        elevenlabs_scribe::ROTATION_RELEASE_MS - elevenlabs_scribe::ROTATION_PREPARE_MS,
    );
    let event = tokio::time::timeout(Duration::from_secs(2), rx.recv())
        .await
        .unwrap();
    assert!(
        matches!(event,Some(LiveTranslateServerEvent::Error{code,message}) if code=="openrouter_scribe_quota_exhausted" && code==message)
    );
    tokio::time::timeout(Duration::from_secs(2), server)
        .await
        .unwrap()
        .unwrap();
    assert!(rx.try_recv().is_err());
    client.disconnect().await;
}

#[tokio::test]
async fn throttled_commit_waits_for_vad_only_until_the_deadline() {
    let (client, mut rx, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        let Some(Ok(Message::Text(text))) = socket.next().await else {
            panic!("expected one commit")
        };
        let frame: Value = serde_json::from_str(&text).unwrap();
        assert_eq!(frame["commit"], true);
        send(&mut socket, json!({"message_type":"commit_throttled"})).await;
        assert!(matches!(socket.next().await, Some(Ok(Message::Close(_)))));
    });
    client.connect("task").await.unwrap();
    client.send_audio(&[4; 544]).await.unwrap();
    tokio::time::timeout(
        Duration::from_secs(1),
        client.finish(Duration::from_millis(200)),
    )
    .await
    .unwrap();
    assert!(matches!(
        rx.recv().await,
        Some(LiveTranslateServerEvent::SessionCreated)
    ));
    assert!(matches!(
        rx.recv().await,
        Some(LiveTranslateServerEvent::SessionFinished)
    ));
    assert!(rx.try_recv().is_err());
    tokio::time::timeout(Duration::from_secs(1), server)
        .await
        .unwrap()
        .unwrap();
}

#[tokio::test]
async fn silence_acknowledges_the_commit_without_creating_a_subtitle() {
    let (client, mut rx, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        assert!(matches!(socket.next().await, Some(Ok(Message::Text(_)))));
        send(
            &mut socket,
            json!({"message_type":"committed_transcript","text":""}),
        )
        .await;
        assert!(matches!(socket.next().await, Some(Ok(Message::Close(_)))));
    });
    client.connect("task").await.unwrap();
    client.send_audio(&[1; 128]).await.unwrap();
    tokio::time::timeout(
        Duration::from_secs(1),
        client.finish(Duration::from_secs(3)),
    )
    .await
    .unwrap();
    assert!(matches!(
        rx.recv().await,
        Some(LiveTranslateServerEvent::SessionCreated)
    ));
    assert!(matches!(
        rx.recv().await,
        Some(LiveTranslateServerEvent::SessionFinished)
    ));
    assert!(rx.try_recv().is_err());
    server.await.unwrap();
}

#[tokio::test]
async fn dual_clients_keep_independent_utterance_ids() {
    let (first, mut first_rx, first_listener) = fixture().await;
    let (second, mut second_rx, second_listener) =
        fixture_with_source(SourceLanguage::Japanese).await;
    let serve = |listener: TcpListener, text: &'static str| async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        send(
            &mut socket,
            json!({"message_type":"committed_transcript","text":text}),
        )
        .await;
        tokio::time::sleep(Duration::from_millis(200)).await;
    };
    let first_server = tokio::spawn(serve(first_listener, "one"));
    let second_server = tokio::spawn(serve(second_listener, "two"));
    first.connect("a").await.unwrap();
    second.connect("b").await.unwrap();
    match next_content(&mut first_rx).await {
        LiveTranslateServerEvent::SourceUtteranceFinal {
            utterance_id, text, ..
        } => {
            assert_eq!(utterance_id, 1);
            assert_eq!(text, "one");
        }
        other => panic!("{other:?}"),
    }
    match next_content(&mut second_rx).await {
        LiveTranslateServerEvent::SourceUtteranceFinal {
            utterance_id, text, ..
        } => {
            assert_eq!(utterance_id, 1);
            assert_eq!(text, "two");
        }
        other => panic!("{other:?}"),
    }
    first.disconnect().await;
    second.disconnect().await;
    first_server.await.unwrap();
    second_server.await.unwrap();
}

#[tokio::test]
async fn odd_length_and_oversize_pcm_are_rejected() {
    let (client, _receiver, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        tokio::time::sleep(Duration::from_millis(200)).await;
    });
    client.connect("task").await.unwrap();
    assert_eq!(
        client.send_audio(&[1]).await.unwrap_err(),
        ElevenLabsScribeClientError::InvalidAudio
    );
    assert_eq!(
        client
            .send_audio(&vec![0_u8; elevenlabs_scribe::MAX_PCM_CHUNK_BYTES + 2])
            .await
            .unwrap_err(),
        ElevenLabsScribeClientError::InvalidAudio
    );
    client.disconnect().await;
    server.await.unwrap();
}

fn decode_pcm(frame: &Value) -> Vec<u8> {
    base64::Engine::decode(
        &base64::engine::general_purpose::STANDARD,
        frame["audio_base_64"].as_str().unwrap(),
    )
    .unwrap()
}

#[tokio::test]
async fn continuous_speech_commits_on_pauses_shorter_than_one_and_a_half_seconds() {
    let (client, mut receiver, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let (mut socket, request) = accept(&listener).await;
        let uri = request.uri().to_string();
        assert!(uri.contains("vad_silence_threshold_secs=0.5"));
        send(&mut socket, started()).await;
        let mut heard_speech = false;
        let mut silence_ms = 0_u64;
        let mut commits = 0_u8;
        let sentences = ["Ask not what your country can do.", "Ask what you can do."];
        loop {
            match socket.next().await {
                Some(Ok(Message::Text(text))) => {
                    let frame: Value = serde_json::from_str(&text).unwrap();
                    let pcm = decode_pcm(&frame);
                    let silent = pcm.iter().all(|&byte| byte == 0);
                    if silent {
                        silence_ms += elevenlabs_scribe::FRAME_DURATION_MS;
                    } else if (commits as usize) < sentences.len() {
                        heard_speech = true;
                        silence_ms = 0;
                        send(
                            &mut socket,
                            json!({"message_type":"partial_transcript","text":sentences[commits as usize]}),
                        )
                        .await;
                    }
                    // Honor the client's requested 0.5s VAD window. A 0.8s
                    // pause must commit; the old 1.5s default would not.
                    if heard_speech
                        && (commits as usize) < sentences.len()
                        && (silence_ms >= elevenlabs_scribe::VAD_SILENCE_THRESHOLD_MS
                            || frame["commit"] == true)
                    {
                        send(
                            &mut socket,
                            json!({"message_type":"committed_transcript","text":sentences[commits as usize]}),
                        )
                        .await;
                        commits += 1;
                        heard_speech = false;
                        silence_ms = 0;
                    }
                }
                Some(Ok(Message::Close(_))) | None => break,
                _ => {}
            }
        }
        commits
    });
    client.connect("task").await.unwrap();
    let speech = vec![3_u8; elevenlabs_scribe::FRAME_BYTES];
    let silence = vec![0_u8; elevenlabs_scribe::FRAME_BYTES];
    for _ in 0..3 {
        client.send_audio(&speech).await.unwrap();
    }
    for _ in 0..4 {
        client.send_audio(&silence).await.unwrap();
    }
    for _ in 0..3 {
        client.send_audio(&speech).await.unwrap();
    }
    for _ in 0..4 {
        client.send_audio(&silence).await.unwrap();
    }
    let mut finals = Vec::new();
    let deadline = tokio::time::Instant::now() + Duration::from_secs(8);
    while finals.len() < 2 && tokio::time::Instant::now() < deadline {
        match tokio::time::timeout(Duration::from_millis(300), next_content(&mut receiver)).await {
            Ok(LiveTranslateServerEvent::SourceUtteranceFinal { text, .. }) => finals.push(text),
            Ok(_) => {}
            Err(_) => {}
        }
    }
    assert_eq!(
        finals,
        vec![
            "Ask not what your country can do.".to_string(),
            "Ask what you can do.".to_string()
        ]
    );
    client.disconnect().await;
    assert_eq!(server.await.unwrap(), 2);
}

#[tokio::test]
async fn stop_waits_for_a_long_draft_commit_beyond_the_old_short_timeout() {
    let (client, mut receiver, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        let mut partials = 0;
        loop {
            match socket.next().await {
                Some(Ok(Message::Text(text))) => {
                    let frame: Value = serde_json::from_str(&text).unwrap();
                    if frame["commit"] != true {
                        partials += 1;
                        send(
                            &mut socket,
                            json!({"message_type":"partial_transcript","text":"and those who are qualified to do a job abroad"}),
                        )
                        .await;
                    } else {
                        // Longer than the previous 2.5s Scribe finish budget.
                        tokio::time::sleep(Duration::from_millis(3_200)).await;
                        send(
                            &mut socket,
                            json!({"message_type":"committed_transcript","text":"and those who are qualified to do a job abroad"}),
                        )
                        .await;
                    }
                }
                Some(Ok(Message::Close(_))) | None => break,
                _ => {}
            }
        }
        partials
    });
    client.connect("task").await.unwrap();
    for _ in 0..4 {
        client
            .send_audio(&vec![5_u8; elevenlabs_scribe::FRAME_BYTES])
            .await
            .unwrap();
    }
    assert!(matches!(
        next_content(&mut receiver).await,
        LiveTranslateServerEvent::SourceUtteranceDraft { .. }
    ));
    client
        .finish(Duration::from_millis(elevenlabs_scribe::FINISH_TIMEOUT_MS))
        .await;
    match next_content(&mut receiver).await {
        LiveTranslateServerEvent::SourceUtteranceFinal { text, .. } => {
            assert_eq!(text, "and those who are qualified to do a job abroad");
        }
        other => panic!("unexpected {other:?}"),
    }
    client.disconnect().await;
    assert!(server.await.unwrap() >= 1);
}

#[tokio::test]
async fn stop_promotes_an_outstanding_long_draft_when_the_server_never_commits() {
    let (client, mut receiver, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        loop {
            match socket.next().await {
                Some(Ok(Message::Text(text))) => {
                    let frame: Value = serde_json::from_str(&text).unwrap();
                    if frame["commit"] != true {
                        send(
                            &mut socket,
                            json!({"message_type":"partial_transcript","text":"the tail of a long unfinished draft"}),
                        )
                        .await;
                    }
                }
                Some(Ok(Message::Close(_))) | None => break,
                _ => {}
            }
        }
    });
    client.connect("task").await.unwrap();
    client
        .send_audio(&vec![7_u8; elevenlabs_scribe::FRAME_BYTES])
        .await
        .unwrap();
    assert!(matches!(
        next_content(&mut receiver).await,
        LiveTranslateServerEvent::SourceUtteranceDraft { .. }
    ));
    let started = tokio::time::Instant::now();
    client.finish(Duration::from_millis(400)).await;
    assert!(started.elapsed() < Duration::from_secs(2));
    match next_content(&mut receiver).await {
        LiveTranslateServerEvent::SourceUtteranceFinal { text, .. } => {
            assert_eq!(text, "the tail of a long unfinished draft");
        }
        other => panic!("unexpected {other:?}"),
    }
    server.await.unwrap();
}

#[test]
fn safety_commit_prefers_a_quiet_pause_with_background_noise_and_caps_unbroken_speech() {
    let speech = vec![9; elevenlabs_scribe::FRAME_BYTES];
    let quiet: Vec<_> = [100_i16, -100_i16]
        .into_iter()
        .cycle()
        .take(elevenlabs_scribe::FRAME_SAMPLES)
        .flat_map(i16::to_le_bytes)
        .collect();
    let mut segment = Segment::default();
    for _ in 0..37 {
        assert!(!segment.push(&speech));
    }
    assert!(!segment.push(&quiet));
    assert!(!segment.push(&quiet));
    assert!(segment.push(&quiet));
    for _ in 0..60 {
        assert!(
            !segment.push(&speech),
            "a pending commit must not be repeated"
        );
    }
    let mut segment = Segment::default();
    for _ in 0..59 {
        assert!(!segment.push(&speech));
    }
    assert!(segment.push(&speech));
}

#[test]
fn distinguishes_empty_ack_withdrawal_and_late_text_after_silence() {
    let stream = StreamProgress::default();
    let silence = [0; elevenlabs_scribe::FRAME_BYTES];
    stream.record_frame(&silence, false);
    assert_eq!(stream.classify_commit("  ", false), CommitKind::EmptyAck);
    assert_eq!(
        stream.classify_commit("noise", false),
        CommitKind::SilenceOnly
    );

    // A single low-amplitude sample suffices. Never use the pause detector
    // to discard quiet speech or assume a later result is a hallucination.
    let mut quiet = silence;
    quiet[0] = 1;
    stream.record_frame(&quiet, false);
    assert_eq!(stream.classify_commit("word", true), CommitKind::Transcript);
    for _ in 0..43 {
        stream.record_frame(&silence, false);
    }
    assert_eq!(
        stream.classify_commit("  ", true),
        CommitKind::WithdrawDraft
    );
    assert_eq!(
        stream.classify_commit("tail", true),
        CommitKind::AfterSilence
    );
    assert_eq!(
        stream.classify_commit("late", false),
        CommitKind::AfterSilence
    );
    stream.record_frame(&quiet, false);
    assert_eq!(
        stream.classify_commit("word", false),
        CommitKind::Transcript
    );
}

#[tokio::test]
async fn zero_only_stream_cannot_create_phantom_captions_or_consume_utterance_ids() {
    let (client, mut rx, listener) = fixture().await;
    let server = tokio::spawn(async move {
        let (mut socket, _) = accept(&listener).await;
        send(&mut socket, started()).await;
        assert!(matches!(socket.next().await, Some(Ok(Message::Text(_)))));
        for kind in ["partial_transcript", "committed_transcript"] {
            send(&mut socket, json!({"message_type":kind,"text":"phantom"})).await;
        }
        // A pong sent after both messages provides an ordering barrier.
        let Some(Ok(Message::Ping(payload))) = socket.next().await else {
            panic!("expected ping")
        };
        socket.send(Message::Pong(payload)).await.unwrap();
        assert!(matches!(socket.next().await, Some(Ok(Message::Text(_)))));
        send(
            &mut socket,
            json!({"message_type":"committed_transcript","text":"first word"}),
        )
        .await;
        assert!(matches!(socket.next().await, Some(Ok(Message::Close(_)))));
    });
    client.connect("task").await.unwrap();
    assert!(matches!(
        rx.recv().await,
        Some(LiveTranslateServerEvent::SessionCreated)
    ));
    client
        .send_audio(&[0; elevenlabs_scribe::FRAME_BYTES])
        .await
        .unwrap();
    client.ping(Duration::from_secs(2)).await.unwrap();
    assert!(rx.try_recv().is_err());
    client
        .send_audio(&[1; elevenlabs_scribe::FRAME_BYTES])
        .await
        .unwrap();
    assert!(matches!(next_content(&mut rx).await,
        LiveTranslateServerEvent::SourceUtteranceFinal {utterance_id:1,text,..} if text=="first word"));
    client.disconnect().await;
    server.await.unwrap();
}

#[test]
fn an_empty_commit_after_speech_retracts_once_and_does_not_swallow_late_text() {
    let progress = StreamProgress::default();
    let mut transcript = TranscriptAssembler::default();
    let mut apply = |event| {
        let filtered = progress.filter_event(event, transcript.has_draft());
        transcript.apply(filtered).unwrap()
    };
    let commit = |text: &str| ServerEvent::Committed { text: text.into() };
    progress.record_frame(&[1; elevenlabs_scribe::FRAME_BYTES], false);
    let first = apply(commit("first")).unwrap();
    assert_eq!(first.sequence, 1);
    let draft = apply(ServerEvent::Partial {
        text: "tentative".into(),
    })
    .unwrap();
    for _ in 0..43 {
        progress.record_frame(&[0; elevenlabs_scribe::FRAME_BYTES], false);
    }
    let withdrawn = apply(commit("  ")).unwrap();
    assert!(withdrawn.is_final && withdrawn.text.is_empty());
    assert_eq!(withdrawn.sequence, draft.sequence);
    assert!(apply(commit("")).is_none());
    let late = apply(commit("tail")).unwrap();
    assert_eq!(late.sequence, draft.sequence + 1);
    assert_eq!(late.text, "tail");
}
