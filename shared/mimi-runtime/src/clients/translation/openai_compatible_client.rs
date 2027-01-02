//! Cancellable, bounded Chat Completions requests to a configured text service.

use crate::core::{
    models::SourceLanguage,
    models::TargetLanguage,
    protocols::translation::openai_compatible,
    protocols::translation::openai_compatible::OpenAICompatibleError,
    protocols::translation::openai_compatible::MAX_RESPONSE_BYTES,
    services::glossary::{
        bound_recent_context, ActiveTranslationGlossary, RecentSubtitleContextPair,
        RECENT_CONTEXT_MAX_CHARS,
    },
};
use futures_util::StreamExt;
use std::sync::{Arc, RwLock};
use std::time::Duration;

// One lock per lane keeps guidance and its short-lived history consistent.
#[derive(Default)]
struct Guidance {
    glossary: ActiveTranslationGlossary,
    revision: u64,
    recent: Vec<RecentSubtitleContextPair>,
}

impl Guidance {
    fn reset(&mut self) {
        self.revision = self.revision.wrapping_add(1);
        self.recent.clear();
    }
}

#[derive(Clone)]
pub struct OpenAICompatibleClient {
    endpoint: url::Url,
    api_key: String,
    model: String,
    source: SourceLanguage,
    target: TargetLanguage,
    guidance: Arc<RwLock<Guidance>>,
    client: reqwest::Client,
    timeout: Duration,
}

impl OpenAICompatibleClient {
    pub(crate) fn network_endpoint(&self) -> url::Url {
        self.endpoint.clone()
    }

    pub fn new(
        endpoint: &str,
        api_key: &str,
        model: &str,
        source: SourceLanguage,
        target: TargetLanguage,
    ) -> Result<Self, OpenAICompatibleError> {
        if api_key.chars().any(char::is_control) {
            return Err(OpenAICompatibleError::APIKey);
        }
        let api_key = api_key.trim();
        if api_key.len() > 4096
            || reqwest::header::HeaderValue::from_str(&format!("Bearer {api_key}")).is_err()
        {
            return Err(OpenAICompatibleError::APIKey);
        }
        let endpoint = openai_compatible::endpoint(endpoint)?;
        if api_key.is_empty() && endpoint.host_str() == Some("xindu.xyz") {
            return Err(OpenAICompatibleError::APIKey);
        }
        let _ = rustls::crypto::ring::default_provider().install_default();
        Ok(Self {
            endpoint,
            api_key: api_key.into(),
            model: openai_compatible::validate_model(model)?,
            source,
            target,
            guidance: Arc::default(),
            client: reqwest::Client::builder()
                .redirect(reqwest::redirect::Policy::none())
                .build()
                .map_err(|_| OpenAICompatibleError::Connection)?,
            timeout: Duration::from_secs(8),
        })
    }

    /// Freeze the same validated route used by recognition before work starts.
    pub fn set_network(
        &mut self,
        network: crate::clients::transport::provider_network::ProviderNetwork,
    ) -> Result<(), crate::clients::transport::provider_network::ProviderNetworkError> {
        self.client = network
            .http_client_builder(&self.endpoint)?
            .build()
            .map_err(|_| crate::core::services::network_proxy::ProxyConfigError::BuilderFailed)?;
        Ok(())
    }

    pub fn with_glossary(self, glossary: ActiveTranslationGlossary) -> Self {
        self.update_glossary(glossary);
        self
    }

    pub fn update_glossary(&self, glossary: ActiveTranslationGlossary) {
        let mut state = self.guidance.write().unwrap();
        if state.glossary != glossary {
            state.reset();
            state.glossary = glossary;
        }
    }

    pub(crate) fn clear_recent(&self) {
        self.guidance.write().unwrap().reset();
    }

    pub(crate) fn history_revision(&self) -> Option<u64> {
        let state = self.guidance.read().unwrap();
        state
            .glossary
            .uses_recent_context()
            .then_some(state.revision)
    }

    pub(crate) fn confirm(&self, revision: u64, source: &str, translation: &str) {
        let mut state = self.guidance.write().unwrap();
        if state.revision != revision || !state.glossary.uses_recent_context() {
            return;
        }
        if source.chars().count() + translation.chars().count() > RECENT_CONTEXT_MAX_CHARS {
            state.recent.clear();
            return;
        }
        state.recent.push(RecentSubtitleContextPair {
            source: source.to_owned(),
            translation: translation.to_owned(),
        });
        state.recent = bound_recent_context(&state.recent);
    }

    pub async fn translate(
        &self,
        text: &str,
        source: Option<SourceLanguage>,
    ) -> Result<String, OpenAICompatibleError> {
        let body = {
            let state = self.guidance.read().unwrap();
            openai_compatible::request_with_context(
                text,
                source.unwrap_or(self.source),
                self.target,
                &self.model,
                &self.endpoint,
                &state.glossary,
                &state.recent,
            )?
        };
        tokio::time::timeout(self.timeout, async {
            crate::development_content::request(
                crate::development_content::RequestProtocol::OpenaiCompatible,
                &body,
            );
            let mut request = self.client.post(self.endpoint.clone()).json(&body);
            if !self.api_key.is_empty() {
                request = request.bearer_auth(&self.api_key);
            }
            let response = request.send().await.map_err(|error| {
                if error.is_timeout() {
                    OpenAICompatibleError::Timeout
                } else {
                    OpenAICompatibleError::Connection
                }
            })?;
            if !response.status().is_success() {
                let status = response.status().as_u16();
                let rejection =
                    crate::clients::transport::openai_error::http_rejection(response).await;
                return Err(rejection
                    .filter(|rejection| {
                        !matches!(
                            (status, rejection),
                            (
                                401,
                                crate::core::protocols::openai_error::Rejection::Authentication
                            ) | (
                                429,
                                crate::core::protocols::openai_error::Rejection::RateLimited
                            )
                        )
                    })
                    .map(OpenAICompatibleError::Classified)
                    .unwrap_or(OpenAICompatibleError::Rejected(status)));
            }
            if response
                .content_length()
                .is_some_and(|length| length > MAX_RESPONSE_BYTES as u64)
            {
                return Err(OpenAICompatibleError::TooLarge);
            }
            let mut stream = response.bytes_stream();
            let mut bytes = Vec::new();
            while let Some(chunk) = stream.next().await {
                let chunk = chunk.map_err(|_| OpenAICompatibleError::Connection)?;
                if chunk.len() > MAX_RESPONSE_BYTES - bytes.len() {
                    return Err(OpenAICompatibleError::TooLarge);
                }
                bytes.extend_from_slice(&chunk);
            }
            openai_compatible::decode(&bytes)
        })
        .await
        .map_err(|_| OpenAICompatibleError::Timeout)?
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::clients::transport::provider_network::ProviderNetwork;
    use crate::core::services::network_proxy::{ProxyConfig, ProxyMode};
    use tokio::io::{AsyncReadExt, AsyncWriteExt};

    async fn read_request(socket: &mut tokio::net::TcpStream) -> String {
        let mut bytes = Vec::new();
        loop {
            let mut buffer = [0; 2048];
            let read = socket.read(&mut buffer).await.unwrap();
            assert!(read > 0);
            bytes.extend_from_slice(&buffer[..read]);
            if let Some(end) = bytes.windows(4).position(|b| b == b"\r\n\r\n") {
                let length: usize = String::from_utf8_lossy(&bytes[..end])
                    .lines()
                    .find_map(|line| {
                        line.to_ascii_lowercase()
                            .strip_prefix("content-length:")
                            .map(|n| n.trim().parse().unwrap())
                    })
                    .unwrap();
                if bytes.len() >= end + 4 + length {
                    return String::from_utf8(bytes).unwrap();
                }
            }
        }
    }

    fn direct_client(endpoint: &str) -> OpenAICompatibleClient {
        let mut client = OpenAICompatibleClient::new(
            endpoint,
            "synthetic-translation-key",
            "synthetic-model",
            SourceLanguage::Automatic,
            TargetLanguage::Japanese,
        )
        .unwrap();
        client
            .set_network(
                ProviderNetwork::resolve(&ProxyConfig {
                    mode: ProxyMode::Direct,
                    url: None,
                })
                .unwrap(),
            )
            .unwrap();
        client
    }

    async fn fixture(
        status: u16,
        body: &str,
        chunked: bool,
        extra_headers: &str,
    ) -> (OpenAICompatibleClient, tokio::task::JoinHandle<String>) {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let address = listener.local_addr().unwrap();
        let response = if chunked {
            format!("HTTP/1.1 {status} Fixture\r\n{extra_headers}Transfer-Encoding: chunked\r\nConnection: close\r\n\r\n{:x}\r\n{body}\r\n0\r\n\r\n", body.len())
        } else {
            format!("HTTP/1.1 {status} Fixture\r\n{extra_headers}Content-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len())
        };
        let task = tokio::spawn(async move {
            let (mut socket, _) = listener.accept().await.unwrap();
            let request = read_request(&mut socket).await;
            let _ = socket.write_all(response.as_bytes()).await;
            request
        });
        (direct_client(&format!("http://{address}/proxy/v1")), task)
    }

    #[test]
    fn xindu_requires_a_key_before_connecting() {
        let client = |key| {
            OpenAICompatibleClient::new(
                "https://xindu.xyz/v1",
                key,
                "gpt-6.3-astra",
                SourceLanguage::English,
                TargetLanguage::Japanese,
            )
        };
        assert!(matches!(client("  "), Err(OpenAICompatibleError::APIKey)));
        assert_eq!(
            client("synthetic-key").unwrap().endpoint.as_str(),
            "https://xindu.xyz/v1/chat/completions"
        );
    }

    #[tokio::test]
    async fn xindu_example_uses_non_streaming_chat_and_rejects_partial_results() {
        for (reply, expected) in [
            (
                r#"{"choices":[{"message":{"content":"こんにちは"}}]}"#,
                Ok("こんにちは".to_string()),
            ),
            (
                r#"{"error":{"code":429},"choices":[{"message":{"content":"partial"}}]}"#,
                Err(OpenAICompatibleError::Response),
            ),
        ] {
            let (mut client, server) = fixture(200, reply, false, "").await;
            client.model = "gpt-6.3-astra".into();
            assert_eq!(
                client
                    .translate("Hello", Some(SourceLanguage::English))
                    .await,
                expected
            );
            let request = server.await.unwrap();
            assert!(request.starts_with("POST /proxy/v1/chat/completions HTTP/1.1"));
            assert!(request.contains("authorization: Bearer synthetic-translation-key"));
            let body: serde_json::Value =
                serde_json::from_str(request.split_once("\r\n\r\n").unwrap().1).unwrap();
            assert_eq!(body["model"], "gpt-6.3-astra");
            assert_eq!(body["stream"], false);
        }
    }

    #[tokio::test]
    async fn sends_model_messages_and_only_the_translation_key() {
        let (client, server) = fixture(
            200,
            r#"{"choices":[{"message":{"content":"Synthetic translation"}}]}"#,
            false,
            "",
        )
        .await;
        assert_eq!(
            client
                .translate("Synthetic source", Some(SourceLanguage::English))
                .await
                .unwrap(),
            "Synthetic translation"
        );
        let request = server.await.unwrap();
        assert!(request.starts_with("POST /proxy/v1/chat/completions HTTP/1.1"));
        assert!(request.contains("authorization: Bearer synthetic-translation-key"));
        assert!(!request.contains("asr"));
        let body: serde_json::Value =
            serde_json::from_str(request.split_once("\r\n\r\n").unwrap().1).unwrap();
        assert_eq!(body["model"], "synthetic-model");
        assert_eq!(body["stream"], false);
        assert_eq!(body["messages"][1]["content"], "Synthetic source");
        assert!(body["messages"][0]["content"]
            .as_str()
            .unwrap()
            .contains("English into Japanese"));
    }

    #[tokio::test]
    async fn respects_the_configured_proxy_for_custom_destinations() {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let proxy = format!("http://{}", listener.local_addr().unwrap());
        let server = tokio::spawn(async move {
            let (mut socket, _) = listener.accept().await.unwrap();
            let request = read_request(&mut socket).await;
            let body = r#"{"choices":[{"message":{"content":"Synthetic translation"}}]}"#;
            socket
                .write_all(
                    format!(
                        "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
                        body.len()
                    )
                    .as_bytes(),
                )
                .await
                .unwrap();
            request
        });
        let mut client = direct_client("http://127.0.0.1:9/v1");
        client
            .set_network(
                ProviderNetwork::resolve(&ProxyConfig {
                    mode: ProxyMode::Custom,
                    url: Some(proxy),
                })
                .unwrap(),
            )
            .unwrap();
        assert_eq!(
            client.translate("Synthetic source", None).await.unwrap(),
            "Synthetic translation"
        );
        assert!(server
            .await
            .unwrap()
            .starts_with("POST http://127.0.0.1:9/v1/chat/completions HTTP/1.1"));
    }

    #[tokio::test]
    async fn quota_fixture_stops_retries_and_never_forwards_the_response() {
        let (client, server) = fixture(
            429,
            r#"{"error":{"code":"insufficient_quota","message":"SYNTHETIC"}}"#,
            true,
            "",
        )
        .await;
        let error = client
            .translate("Synthetic source", None)
            .await
            .unwrap_err();
        assert!(!error.retryable(), "{error:?}");
        assert!(!format!("{error:?} {error}").contains("SYNTHETIC"));
        server.await.unwrap();
    }

    #[tokio::test]
    async fn rejects_http_and_malformed_responses_without_disclosing_body() {
        for (status, body, expected) in [
            (
                401,
                "private provider data",
                OpenAICompatibleError::Rejected(401),
            ),
            (
                403,
                "private provider data",
                OpenAICompatibleError::Classified(
                    crate::core::protocols::openai_error::Rejection::Access(
                        crate::core::protocols::openai_error::AccessFailure::Permission,
                    ),
                ),
            ),
            (
                429,
                "private provider data",
                OpenAICompatibleError::Rejected(429),
            ),
            (200, "invalid", OpenAICompatibleError::Response),
            (
                200,
                r#"{"choices":[{"message":{"content":""}}]}"#,
                OpenAICompatibleError::Response,
            ),
            (
                200,
                r#"{"error":{"message":"private provider data"}}"#,
                OpenAICompatibleError::Response,
            ),
        ] {
            let (client, server) = fixture(status, body, false, "").await;
            let error = client
                .translate("Synthetic source", None)
                .await
                .unwrap_err();
            assert_eq!(error, expected);
            assert!(!error.to_string().contains("private"));
            server.await.unwrap();
        }
    }

    #[tokio::test]
    async fn never_follows_redirects_to_another_destination() {
        let redirect = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let location = format!(
            "Location: http://{}/leak\r\n",
            redirect.local_addr().unwrap()
        );
        let (client, server) = fixture(302, "", false, &location).await;
        assert_eq!(
            client.translate("Synthetic source", None).await,
            Err(OpenAICompatibleError::Rejected(302))
        );
        server.await.unwrap();
        assert!(
            tokio::time::timeout(Duration::from_millis(50), redirect.accept())
                .await
                .is_err()
        );
    }

    #[tokio::test]
    async fn bodies_and_translated_text_are_bounded_without_content_length() {
        let text = "x".repeat(openai_compatible::MAX_TRANSLATION_BYTES + 1);
        let large_translation =
            serde_json::json!({"choices":[{"message":{"content":text}}]}).to_string();
        for body in [" ".repeat(MAX_RESPONSE_BYTES + 1), large_translation] {
            for chunked in [false, true] {
                let (client, server) = fixture(200, &body, chunked, "").await;
                assert_eq!(
                    client.translate("Synthetic source", None).await,
                    Err(OpenAICompatibleError::TooLarge)
                );
                server.await.unwrap();
            }
        }
    }

    #[tokio::test]
    async fn stalled_body_has_a_total_deadline_and_dropping_work_closes_transport() {
        for cancel in [false, true] {
            let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
            let mut client = direct_client(&format!("http://{}", listener.local_addr().unwrap()));
            client.timeout = Duration::from_millis(100);
            let (ready_tx, ready_rx) = tokio::sync::oneshot::channel();
            let server = tokio::spawn(async move {
                let (mut socket, _) = listener.accept().await.unwrap();
                read_request(&mut socket).await;
                socket
                    .write_all(b"HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n")
                    .await
                    .unwrap();
                ready_tx.send(()).unwrap();
                let mut buffer = [0; 1];
                // Cancellation may close TCP with FIN or RST; both prove the
                // stalled transport ended. Other errors and timeouts still fail.
                match tokio::time::timeout(Duration::from_secs(2), socket.read(&mut buffer))
                    .await
                    .unwrap()
                {
                    Ok(count) => count,
                    Err(error) if error.kind() == std::io::ErrorKind::ConnectionReset => 0,
                    Err(error) => panic!("unexpected transport close error: {error}"),
                }
            });
            let task =
                tokio::spawn(async move { client.translate("Synthetic source", None).await });
            ready_rx.await.unwrap();
            if cancel {
                task.abort();
                assert!(task.await.unwrap_err().is_cancelled());
            } else {
                assert_eq!(task.await.unwrap(), Err(OpenAICompatibleError::Timeout));
            }
            assert_eq!(server.await.unwrap(), 0);
        }
    }
    #[tokio::test]
    async fn chatmock_can_translate_without_a_bearer_key_and_never_exposes_reasoning() {
        let (mut client, server) = fixture(
            200,
            r#"{"choices":[{"finish_reason":"stop","message":{"content":"<think>Synthetic reasoning.</think> Synthetic translation"}}]}"#,
            false,
            "",
        ).await;
        client.api_key.clear();
        let anonymous = OpenAICompatibleClient::new(
            client.endpoint.as_str(),
            "",
            "synthetic-model",
            SourceLanguage::Automatic,
            TargetLanguage::Japanese,
        )
        .unwrap();
        assert!(anonymous.api_key.is_empty());
        assert_eq!(
            client.translate("Synthetic source", None).await.unwrap(),
            "Synthetic translation"
        );
        let request = server.await.unwrap();
        assert!(!request.to_ascii_lowercase().contains("authorization:"));
        let body: serde_json::Value =
            serde_json::from_str(request.split_once("\r\n\r\n").unwrap().1).unwrap();
        assert_eq!(body["stream"], false);
        assert!(!body.as_object().unwrap().contains_key("reasoning_compat"));
    }

    #[tokio::test]
    async fn chatmock_malformed_or_incomplete_reasoning_fails_without_provider_content() {
        for body in [
            r#"{"choices":[{"finish_reason":"stop","message":{"content":"<think>private unfinished reasoning"}}]}"#,
            r#"{"choices":[{"finish_reason":null,"message":{"content":"private unfinished text"}}]}"#,
            r#"{"choices":[{"finish_reason":"tool_calls","message":{"content":"private tool description"}}]}"#,
        ] {
            let (client, server) = fixture(200, body, false, "").await;
            let error = client
                .translate("Synthetic source", None)
                .await
                .unwrap_err();
            assert_eq!(error, OpenAICompatibleError::Response);
            assert!(!error.to_string().contains("private"));
            server.await.unwrap();
        }
    }

    #[test]
    fn optional_bearer_keys_remain_bounded_and_reject_control_characters() {
        for key in ["", "  ", "synthetic-key"] {
            assert!(OpenAICompatibleClient::new(
                "http://127.0.0.1:8000/v1",
                key,
                "synthetic-model",
                SourceLanguage::English,
                TargetLanguage::Japanese
            )
            .is_ok());
        }
        for key in ["\n", "synthetic\r\nkey", &"x".repeat(4097)] {
            assert!(matches!(
                OpenAICompatibleClient::new(
                    "http://127.0.0.1:8000/v1",
                    key,
                    "synthetic-model",
                    SourceLanguage::English,
                    TargetLanguage::Japanese
                ),
                Err(OpenAICompatibleError::APIKey)
            ));
        }
    }

    #[test]
    fn disabled_or_stale_finals_cannot_repopulate_history() {
        let client = OpenAICompatibleClient::new(
            "https://example.com/v1",
            "key",
            "model",
            SourceLanguage::Japanese,
            TargetLanguage::SimplifiedChinese,
        )
        .unwrap();
        assert!(client.history_revision().is_none());
        let active = ActiveTranslationGlossary {
            context: "demo".into(),
            include_recent_context: true,
            ..Default::default()
        };
        client.update_glossary(active.clone());
        let revision = client.history_revision().unwrap();
        client.confirm(revision, "A", "B");
        assert_eq!(client.guidance.read().unwrap().recent.len(), 1);
        client.update_glossary(ActiveTranslationGlossary::default());
        assert!(client.history_revision().is_none());
        client.update_glossary(active);
        client.confirm(revision, "C", "D");
        assert!(client.guidance.read().unwrap().recent.is_empty());
        let revision = client.history_revision().unwrap();
        client.confirm(revision, "E", "F");
        client.clear_recent();
        client.confirm(revision, "G", "H");
        assert!(client.guidance.read().unwrap().recent.is_empty());
    }

    #[tokio::test]
    async fn live_glossary_updates_apply_immediately_to_next_request_with_recent_context() {
        use crate::core::services::glossary::GlossaryTerm;

        let (client, server) = fixture(
            200,
            r#"{"choices":[{"message":{"content":"樱巫女开始直播了"}}]}"#,
            false,
            "",
        )
        .await;
        client.update_glossary(ActiveTranslationGlossary {
            terms: vec![GlossaryTerm::new("みこ", "樱巫女")],
            context: "Japanese VTuber stream".into(),
            include_recent_context: true,
        });
        client.confirm(
            client.history_revision().unwrap(),
            "配信始まった",
            "直播开始了",
        );
        let out = client
            .translate("みこ来たよ", Some(SourceLanguage::Japanese))
            .await
            .unwrap();
        assert_eq!(out, "樱巫女开始直播了");
        let request = server.await.unwrap();
        let body: serde_json::Value =
            serde_json::from_str(request.split_once("\r\n\r\n").unwrap().1).unwrap();
        let system = body["messages"][0]["content"].as_str().unwrap();
        assert!(system.contains("Japanese VTuber stream"));
        assert!(system.contains("- みこ => 樱巫女"));
        assert!(system.contains("- 配信始まった => 直播开始了"));
    }
}
