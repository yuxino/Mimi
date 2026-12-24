//! Bounded model discovery for OpenAI-compatible HTTP speech recognition.

use crate::clients::transport::provider_network::ProviderNetwork;
use crate::core::protocols::endpoint::resolve_http_endpoint;
use crate::core::protocols::recognition::openai_http_asr;
use crate::core::protocols::recognition::openai_http_asr::MAX_MODEL_CATALOG_BYTES;
use crate::core::services::provider::ProviderKind;
use futures_util::StreamExt;
use serde_json::Value;
use std::collections::HashSet;
use std::time::Duration;

const MODEL_CATALOG_TIMEOUT: Duration = Duration::from_secs(12);

#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
pub enum SpeechModelCatalogError {
    #[error("custom_speech_endpoint_invalid")]
    InvalidEndpoint,
    #[error(transparent)]
    Access(#[from] crate::core::protocols::openai_error::AccessFailure),
    #[error("custom_speech_authentication_failed")]
    AuthenticationFailed,
    #[error("custom_speech_quota_exhausted")]
    QuotaExhausted,
    #[error("custom_speech_rate_limited")]
    RateLimited,
    #[error("provider_unreachable")]
    Unreachable,
    #[error("provider_timeout")]
    SetupTimeout,
    #[error("custom_speech_session_rejected")]
    SessionRejected,
    #[error("custom_speech_model_catalog_invalid")]
    InvalidResponse,
    #[error("speech_model_catalog_unsupported")]
    UnsupportedProvider,
}

impl From<crate::core::protocols::openai_error::Rejection> for SpeechModelCatalogError {
    fn from(error: crate::core::protocols::openai_error::Rejection) -> Self {
        use crate::core::protocols::openai_error::Rejection;
        match error {
            Rejection::Authentication => Self::AuthenticationFailed,
            Rejection::Access(reason) => Self::Access(reason),
            Rejection::Quota => Self::QuotaExhausted,
            Rejection::RateLimited => Self::RateLimited,
        }
    }
}

fn transport_error(error: reqwest::Error) -> SpeechModelCatalogError {
    if error.is_timeout() {
        SpeechModelCatalogError::SetupTimeout
    } else {
        SpeechModelCatalogError::Unreachable
    }
}

/// Fetch the selectable transcription models from the configured service.
/// OpenRouter uses its dedicated public STT catalog; other OpenAI-compatible
/// gateways use `/models` and the credential is forwarded only to that URL.
pub async fn fetch_speech_models(
    endpoint: &str,
    api_key: &str,
    network: &ProviderNetwork,
) -> Result<Vec<String>, SpeechModelCatalogError> {
    let endpoint = openai_http_asr::endpoint(endpoint)
        .map_err(|_| SpeechModelCatalogError::InvalidEndpoint)?;
    let api_key = if endpoint == openai_http_asr::openrouter_endpoint() {
        ""
    } else {
        api_key.trim()
    };
    if api_key.len() > 4096
        || api_key.chars().any(char::is_control)
        || reqwest::header::HeaderValue::from_str(&format!("Bearer {api_key}")).is_err()
    {
        return Err(SpeechModelCatalogError::AuthenticationFailed);
    }
    let url = openai_http_asr::model_catalog_url(&endpoint);
    let bytes = fetch_catalog_bytes(&url, api_key, false, network).await?;
    openai_http_asr::parse_model_catalog(&endpoint, &bytes)
        .map_err(|_| SpeechModelCatalogError::InvalidResponse)
}

fn validate_override_catalog_key(api_key: &str) -> Result<&str, SpeechModelCatalogError> {
    let api_key = api_key.trim();
    if api_key.is_empty()
        || api_key.len() > 4096
        || api_key.chars().any(char::is_control)
        || reqwest::header::HeaderValue::from_str(&format!("Bearer {api_key}")).is_err()
    {
        return Err(SpeechModelCatalogError::AuthenticationFailed);
    }
    Ok(api_key)
}

async fn fetch_catalog_bytes(
    url: &url::Url,
    api_key: &str,
    google_api_key_header: bool,
    network: &ProviderNetwork,
) -> Result<Vec<u8>, SpeechModelCatalogError> {
    let client = network
        .http_client_builder(url)
        .map_err(|_| SpeechModelCatalogError::Unreachable)?
        .build()
        .map_err(|_| SpeechModelCatalogError::Unreachable)?;
    let mut request = client.get(url.clone()).timeout(MODEL_CATALOG_TIMEOUT);
    request = if google_api_key_header {
        request.header("x-goog-api-key", api_key)
    } else if api_key.is_empty() {
        request
    } else {
        request.bearer_auth(api_key)
    };
    let response = request.send().await.map_err(transport_error)?;
    if !response.status().is_success() {
        let status = response.status().as_u16();
        let rejection = crate::clients::transport::openai_error::http_rejection(response).await;
        return Err(rejection.map(Into::into).unwrap_or(match status {
            408 | 504 => SpeechModelCatalogError::SetupTimeout,
            _ => SpeechModelCatalogError::SessionRejected,
        }));
    }
    if response
        .content_length()
        .is_some_and(|length| length > MAX_MODEL_CATALOG_BYTES as u64)
    {
        return Err(SpeechModelCatalogError::InvalidResponse);
    }
    let mut stream = response.bytes_stream();
    let mut bytes = Vec::new();
    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(transport_error)?;
        if chunk.len() > MAX_MODEL_CATALOG_BYTES - bytes.len() {
            return Err(SpeechModelCatalogError::InvalidResponse);
        }
        bytes.extend_from_slice(&chunk);
    }
    Ok(bytes)
}

fn push_unique_model(
    models: &mut Vec<String>,
    seen: &mut HashSet<String>,
    provider: ProviderKind,
    raw: &str,
) {
    let id = raw.trim();
    if id.is_empty()
        || id.len() > 128
        || !crate::core::services::provider::speech_model_override_is_valid_for(provider, id)
        || !seen.insert(id.to_owned())
    {
        return;
    }
    models.push(id.to_owned());
}

/// OpenAI's `/v1/models` is not scoped to speech. Each override slot uses a
/// different protocol family, so keep only the families that the selected
/// slot's client can actually drive.
fn openai_style_model_supports_slot(provider: ProviderKind, slot: &str, id: &str) -> bool {
    match (provider, slot) {
        (ProviderKind::OpenAIRealtime, "translation") => id.starts_with("gpt-realtime-translate"),
        (ProviderKind::OpenAIRealtime, "recognition") => id.starts_with("gpt-live-transcribe"),
        (ProviderKind::OpenAIRealtime, "sourceTranscription") => {
            id.starts_with("gpt-realtime-whisper")
        }
        (ProviderKind::XAIRealtime, "translation") => {
            id.starts_with("grok-voice") && !id.contains("transcribe")
        }
        (ProviderKind::XAIRealtime, "recognition") => id.starts_with("grok-voice-transcribe"),
        (ProviderKind::XAIRealtime, "sourceTranscription") => id.starts_with("grok-transcribe"),
        _ => false,
    }
}

fn parse_openai_style_models(
    bytes: &[u8],
    provider: ProviderKind,
    slot: &str,
) -> Result<Vec<String>, SpeechModelCatalogError> {
    let value: Value =
        serde_json::from_slice(bytes).map_err(|_| SpeechModelCatalogError::InvalidResponse)?;
    if value.get("error").is_some_and(|error| !error.is_null()) {
        return Err(SpeechModelCatalogError::InvalidResponse);
    }
    let data = value
        .get("data")
        .and_then(Value::as_array)
        .ok_or(SpeechModelCatalogError::InvalidResponse)?;
    let mut models = Vec::new();
    let mut seen = HashSet::new();
    for item in data {
        if let Some(id) = item
            .as_str()
            .or_else(|| item.get("id").and_then(Value::as_str))
        {
            if openai_style_model_supports_slot(provider, slot, id) {
                push_unique_model(&mut models, &mut seen, provider, id);
            }
        }
    }
    Ok(models)
}

fn parse_gemini_models(value: &Value, slot: &str) -> Result<Vec<String>, SpeechModelCatalogError> {
    if value.get("error").is_some_and(|error| !error.is_null()) {
        return Err(SpeechModelCatalogError::InvalidResponse);
    }
    let data = value
        .get("models")
        .and_then(Value::as_array)
        .ok_or(SpeechModelCatalogError::InvalidResponse)?;
    let mut models = Vec::new();
    let mut seen = HashSet::new();
    for item in data {
        let Some(name) = item.get("name").and_then(Value::as_str) else {
            continue;
        };
        let id = name.strip_prefix("models/").unwrap_or(name);
        // Gemini Live Translate accepts `translationConfig`; the separate
        // transcribe-live models use `inputAudioTranscription` only. Other
        // live/native-audio models are conversational and not valid here.
        let compatible_slot = match slot {
            "translation" => id.contains("live-translate"),
            "recognition" | "sourceTranscription" => id.contains("transcribe-live"),
            _ => false,
        };
        // An explicitly listed set of methods takes precedence over a model's name.
        let speech_capable = item
            .get("supportedGenerationMethods")
            .is_none_or(|methods| {
                methods
                    .as_array()
                    .is_some_and(|items| items.iter().any(|method| method == "bidiGenerateContent"))
            });
        if !speech_capable || !compatible_slot {
            continue;
        }
        push_unique_model(&mut models, &mut seen, ProviderKind::GoogleGeminiLive, id);
    }
    Ok(models)
}

fn parse_openrouter_realtime_models(bytes: &[u8]) -> Result<Vec<String>, SpeechModelCatalogError> {
    let value: Value =
        serde_json::from_slice(bytes).map_err(|_| SpeechModelCatalogError::InvalidResponse)?;
    if value.get("error").is_some_and(|error| !error.is_null()) {
        return Err(SpeechModelCatalogError::InvalidResponse);
    }
    let data = value
        .get("data")
        .and_then(Value::as_array)
        .ok_or(SpeechModelCatalogError::InvalidResponse)?;
    let mut models = Vec::new();
    let mut seen = HashSet::new();
    for item in data {
        let Some(id) = item.get("id").and_then(Value::as_str) else {
            continue;
        };
        let audio_input = item
            .get("input_modalities")
            .and_then(Value::as_array)
            .is_some_and(|modalities| {
                modalities
                    .iter()
                    .any(|modality| modality.get("type").and_then(Value::as_str) == Some("audio"))
            });
        let audio_or_text_output = item
            .get("output_modalities")
            .and_then(Value::as_array)
            .is_some_and(|modalities| {
                modalities.iter().any(|modality| {
                    matches!(
                        modality.get("type").and_then(Value::as_str),
                        Some("audio" | "text")
                    )
                })
            });
        // OpenAI-Realtime-compatible schema is not enough: several relay
        // protocols omit caller transcripts or do not finalize pairs for
        // Mimi's caption pipeline. Keep the providers exercised end-to-end
        // (source + translation + final pair) with Mimi's OpenRouter client.
        let compatible_protocol =
            item.get("endpoints")
                .and_then(Value::as_array)
                .is_some_and(|endpoints| {
                    endpoints.iter().any(|endpoint| {
                        endpoint.get("event_schema").and_then(Value::as_str)
                            == Some("openai_realtime")
                            && matches!(
                                endpoint.get("protocol").and_then(Value::as_str),
                                Some(
                                    "xai_realtime"
                                        | "alibaba_realtime"
                                        | "gemini_live"
                                        | "gemini_live_duplex"
                                        | "elevenlabs_realtime"
                                )
                            )
                    })
                });
        if audio_input && audio_or_text_output && compatible_protocol {
            push_unique_model(&mut models, &mut seen, ProviderKind::OpenRouterRealtime, id);
        }
    }
    Ok(models)
}

/// Endpoint of the provider's model catalog. Android uses this to resolve its
/// platform proxy/trust snapshot before calling `fetch_override_models`.
pub fn override_catalog_url(
    provider: ProviderKind,
    endpoint_override: Option<&str>,
    slot: &str,
) -> Result<url::Url, SpeechModelCatalogError> {
    let supported = match slot {
        "translation" => provider.supports_translation_model_override(),
        "recognition" => provider.supports_recognition_model_override(),
        "sourceTranscription" => provider.supports_source_transcription_model_override(),
        "qwenMt" => provider.supports_qwen_mt_model_override(),
        _ => return Err(SpeechModelCatalogError::InvalidEndpoint),
    };
    if !supported {
        return Err(SpeechModelCatalogError::UnsupportedProvider);
    }
    let url = match provider {
        ProviderKind::OpenAIRealtime => resolve_http_endpoint(
            endpoint_override,
            "https://api.openai.com/v1/models",
            "/v1/models",
            &["/v1"],
        ),
        ProviderKind::XAIRealtime => resolve_http_endpoint(
            endpoint_override,
            "https://api.x.ai/v1/models",
            "/v1/models",
            &["/v1"],
        ),
        ProviderKind::GoogleGeminiLive => resolve_http_endpoint(
            endpoint_override,
            "https://generativelanguage.googleapis.com/v1beta/models",
            "/v1beta/models",
            &["/v1beta"],
        ),
        ProviderKind::AlibabaCloud => resolve_http_endpoint(
            endpoint_override,
            "https://dashscope.aliyuncs.com/api/v1/models",
            "/api/v1/models",
            &["/api/v1"],
        ),
        ProviderKind::DeepLX if slot == "recognition" => resolve_http_endpoint(
            endpoint_override,
            "https://dashscope.aliyuncs.com/api/v1/models",
            "/api/v1/models",
            &["/api/v1"],
        ),
        ProviderKind::OpenRouterRealtime => {
            return url::Url::parse("https://openrouter.ai/api/alpha/realtime/models")
                .map_err(|_| SpeechModelCatalogError::InvalidEndpoint);
        }
        _ => return Err(SpeechModelCatalogError::UnsupportedProvider),
    }
    .map_err(|_| SpeechModelCatalogError::InvalidEndpoint)?;
    Ok(url)
}

/// Fetch the model IDs for a built-in speech provider that supports a model
/// override. Each provider exposes its own catalog; the result is normalized to
/// the IDs Mimi stores in `speechModelOverrides`.
pub async fn fetch_override_models(
    provider: ProviderKind,
    endpoint_override: Option<&str>,
    api_key: &str,
    slot: &str,
    network: &ProviderNetwork,
) -> Result<Vec<String>, SpeechModelCatalogError> {
    let api_key = validate_override_catalog_key(api_key)?;
    let url = override_catalog_url(provider, endpoint_override, slot)?;
    // One deadline for the whole action, including all subsequent pages.
    tokio::time::timeout(
        MODEL_CATALOG_TIMEOUT,
        fetch_override_pages(provider, url, api_key, slot, network),
    )
    .await
    .map_err(|_| SpeechModelCatalogError::SetupTimeout)?
}

async fn fetch_override_pages(
    provider: ProviderKind,
    url: url::Url,
    api_key: &str,
    slot: &str,
    network: &ProviderNetwork,
) -> Result<Vec<String>, SpeechModelCatalogError> {
    match provider {
        ProviderKind::OpenAIRealtime | ProviderKind::XAIRealtime => {
            let bytes = fetch_catalog_bytes(&url, api_key, false, network).await?;
            parse_openai_style_models(&bytes, provider, slot)
        }
        ProviderKind::GoogleGeminiLive | ProviderKind::AlibabaCloud | ProviderKind::DeepLX => {
            let google = provider == ProviderKind::GoogleGeminiLive;
            let mut models = Vec::new();
            let mut seen = HashSet::new();
            let mut tokens = HashSet::new();
            let mut token: Option<String> = None;
            for page_no in 1usize..=32 {
                let mut page_url = url.clone();
                if google {
                    page_url.query_pairs_mut().append_pair("pageSize", "1000");
                    if let Some(ref next) = token {
                        page_url.query_pairs_mut().append_pair("pageToken", next);
                    }
                } else {
                    page_url
                        .query_pairs_mut()
                        .append_pair("page_no", &page_no.to_string())
                        .append_pair("page_size", "100");
                }
                let bytes = fetch_catalog_bytes(&page_url, api_key, google, network).await?;
                let (page, more) = if google {
                    let value: Value = serde_json::from_slice(&bytes)
                        .map_err(|_| SpeechModelCatalogError::InvalidResponse)?;
                    token = value
                        .get("nextPageToken")
                        .and_then(Value::as_str)
                        .filter(|next| !next.is_empty())
                        .map(str::to_owned);
                    if token
                        .as_ref()
                        .is_some_and(|next| next.len() > 4096 || !tokens.insert(next.clone()))
                    {
                        return Err(SpeechModelCatalogError::InvalidResponse);
                    }
                    (parse_gemini_models(&value, slot)?, token.is_some())
                } else {
                    let (page, total, returned, size) = parse_alibaba_models(&bytes, slot)?;
                    if returned.is_some_and(|page| page != page_no) {
                        return Err(SpeechModelCatalogError::InvalidResponse);
                    }
                    (page, size != 0 && page_no.saturating_mul(size) < total)
                };
                models.extend(page.into_iter().filter(|model| seen.insert(model.clone())));
                if !more {
                    return Ok(models);
                }
            }
            Err(SpeechModelCatalogError::InvalidResponse)
        }
        ProviderKind::OpenRouterRealtime => {
            let bytes = fetch_catalog_bytes(&url, api_key, false, network).await?;
            parse_openrouter_realtime_models(&bytes)
        }
        _ => Err(SpeechModelCatalogError::UnsupportedProvider),
    }
}

fn parse_alibaba_models(
    bytes: &[u8],
    slot: &str,
) -> Result<(Vec<String>, usize, Option<usize>, usize), SpeechModelCatalogError> {
    let value: Value =
        serde_json::from_slice(bytes).map_err(|_| SpeechModelCatalogError::InvalidResponse)?;
    if value
        .get("success")
        .and_then(Value::as_bool)
        .is_some_and(|success| !success)
        || value.get("code").is_some_and(|code| !code.is_null())
    {
        return Err(SpeechModelCatalogError::InvalidResponse);
    }
    let output = value
        .get("output")
        .ok_or(SpeechModelCatalogError::InvalidResponse)?;
    let data = output
        .get("models")
        .and_then(Value::as_array)
        .ok_or(SpeechModelCatalogError::InvalidResponse)?;
    let total = output
        .get("total")
        .and_then(Value::as_u64)
        .unwrap_or(data.len() as u64) as usize;
    let returned_page = output
        .get("page_no")
        .and_then(Value::as_u64)
        .map(|page| page as usize);
    let page_size = output
        .get("page_size")
        .and_then(Value::as_u64)
        .unwrap_or(data.len() as u64) as usize;
    let mut models = Vec::new();
    let mut seen = HashSet::new();
    for item in data {
        let Some(id) = item.get("model").and_then(Value::as_str) else {
            continue;
        };
        // The catalog exposes several DashScope protocol generations. Mimi's
        // LiveTranslate client speaks the 3.8 workspace host protocol, while
        // its ASR+MT slot uses the Audio3 `qwen-audio-3.*` streaming contract.
        // Keep the list to models that match those protocols: 3.5 LiveTranslate
        // (and other Realtime-ASR families) return partial/unsupported streams
        // through the 3.8 client.
        let supported_family = match slot {
            "translation" => id.starts_with("qwen3.8-livetranslate-"),
            "recognition" | "sourceTranscription" => {
                id.starts_with("qwen-audio-3.")
                    && id.contains("-asr-")
                    && id.ends_with("-streaming")
            }
            "qwenMt" => id.starts_with("qwen-mt-"),
            _ => false,
        };
        if !supported_family {
            continue;
        }
        let capabilities = item.get("capabilities").and_then(Value::as_array);
        let compatible = capabilities.is_some_and(|capabilities| {
            capabilities
                .iter()
                .filter_map(Value::as_str)
                .any(|capability| match slot {
                    "translation" => capability == "Realtime-Audio-Translate",
                    "recognition" | "sourceTranscription" => capability == "Realtime-ASR",
                    "qwenMt" => capability == "TG",
                    _ => false,
                })
        });
        if compatible {
            push_unique_model(&mut models, &mut seen, ProviderKind::AlibabaCloud, id);
        }
    }
    Ok((models, total, returned_page, page_size))
}

#[cfg(test)]
mod tests {
    use super::*;
    use tokio::io::{AsyncReadExt, AsyncWriteExt};

    #[tokio::test]
    async fn fetches_models_from_loopback_and_forwards_auth_only_to_the_catalog() {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let server = tokio::spawn(async move {
            let (mut socket, _) = listener.accept().await.unwrap();
            let mut raw = Vec::new();
            let mut buffer = [0u8; 2048];
            loop {
                let read = socket.read(&mut buffer).await.unwrap();
                assert!(read > 0);
                raw.extend_from_slice(&buffer[..read]);
                if let Some(end) = raw.windows(4).position(|part| part == b"\r\n\r\n") {
                    raw.truncate(end + 4);
                    break;
                }
            }
            let request = String::from_utf8_lossy(&raw).to_ascii_lowercase();
            assert!(request.contains("get /v1/models"), "{request}");
            assert!(
                request.contains("authorization: bearer synthetic-key"),
                "{request}"
            );
            let body = r#"{"data":[{"id":"whisper-1"},{"id":"custom-model"}]}"#;
            socket
                .write_all(
                    format!(
                        "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                        body.len(),
                        body
                    )
                    .as_bytes(),
                )
                .await
                .unwrap();
        });
        let models = fetch_speech_models(
            &format!("http://{addr}/v1"),
            "synthetic-key",
            &ProviderNetwork::default(),
        )
        .await
        .unwrap();
        assert_eq!(models, vec!["whisper-1", "custom-model"]);
        server.await.unwrap();
    }

    #[tokio::test]
    async fn catalog_follows_the_selected_proxy_and_maps_bounded_errors() {
        use crate::core::services::network_proxy::{ProxyConfig, ProxyMode};
        use SpeechModelCatalogError::*;
        for (status, body, expected) in [
            (401, "opaque", AuthenticationFailed),
            (
                429,
                r#"{"error":{"type":"insufficient_quota","message":"SYNTHETIC"}}"#,
                QuotaExhausted,
            ),
            (402, "opaque", QuotaExhausted),
            (
                403,
                "opaque",
                Access(crate::core::protocols::openai_error::AccessFailure::Permission),
            ),
            (408, "opaque", SetupTimeout),
            (429, "opaque", RateLimited),
            (504, "opaque", SetupTimeout),
            (302, "opaque", SessionRejected),
            (500, "opaque", SessionRejected),
        ] {
            let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
            let proxy = format!("http://{}", listener.local_addr().unwrap());
            let network = ProviderNetwork::resolve(&ProxyConfig {
                mode: ProxyMode::Custom,
                url: Some(proxy),
            })
            .unwrap();
            let server = tokio::spawn(async move {
                let (mut socket, _) = listener.accept().await.unwrap();
                let mut raw = Vec::new();
                while !raw.ends_with(b"\r\n\r\n") {
                    raw.push(socket.read_u8().await.unwrap());
                }
                assert!(raw.starts_with(b"GET http://localhost:9000/v1/models "));
                assert!(!String::from_utf8_lossy(&raw)
                    .to_ascii_lowercase()
                    .contains("authorization:"));
                socket.write_all(format!("HTTP/1.1 {status} Test\r\nLocation: http://localhost:1/\r\nContent-Length: {}\r\n\r\n{body}",body.len()).as_bytes()).await.unwrap();
            });
            assert_eq!(
                fetch_speech_models("http://localhost:9000/v1", "", &network).await,
                Err(expected)
            );
            server.await.unwrap();
        }
    }

    #[tokio::test]
    async fn reports_empty_catalogs_and_rejects_invalid_endpoints_without_network() {
        assert_eq!(
            fetch_speech_models(
                "http://remote.example/v1",
                "synthetic-key",
                &ProviderNetwork::default()
            )
            .await,
            Err(SpeechModelCatalogError::InvalidEndpoint)
        );
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let server = tokio::spawn(async move {
            let (mut socket, _) = listener.accept().await.unwrap();
            let mut buffer = [0u8; 2048];
            let _ = socket.read(&mut buffer).await.unwrap();
            let body = r#"{"data":[]}"#;
            socket
                .write_all(
                    format!(
                        "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                        body.len(),
                        body
                    )
                    .as_bytes(),
                )
                .await
                .unwrap();
        });
        assert_eq!(
            fetch_speech_models(
                &format!("http://{addr}/v1"),
                "",
                &ProviderNetwork::default()
            )
            .await,
            Ok(Vec::new())
        );
        server.await.unwrap();
    }

    #[test]
    fn provider_catalog_parsers_keep_models_compatible_with_each_slot() {
        let openai_body = br#"{"data":[{"id":"gpt-realtime-translate"},{"id":"gpt-realtime-translate-2026-01-01"},{"id":"gpt-live-transcribe"},{"id":"gpt-realtime-whisper"},{"id":"gpt-realtime"},{"id":"gpt-4o-transcribe"},{"id":"bad model"}]}"#;
        assert_eq!(
            parse_openai_style_models(openai_body, ProviderKind::OpenAIRealtime, "translation")
                .unwrap(),
            vec![
                "gpt-realtime-translate",
                "gpt-realtime-translate-2026-01-01"
            ]
        );
        assert_eq!(
            parse_openai_style_models(openai_body, ProviderKind::OpenAIRealtime, "recognition")
                .unwrap(),
            vec!["gpt-live-transcribe"]
        );
        assert_eq!(
            parse_openai_style_models(
                openai_body,
                ProviderKind::OpenAIRealtime,
                "sourceTranscription"
            )
            .unwrap(),
            vec!["gpt-realtime-whisper"]
        );

        let xai_body = br#"{"data":[{"id":"grok-voice-latest"},{"id":"grok-voice-1.5"},{"id":"grok-voice-transcribe-2.0"},{"id":"grok-transcribe"},{"id":"grok-4.3"}]}"#;
        assert_eq!(
            parse_openai_style_models(xai_body, ProviderKind::XAIRealtime, "translation").unwrap(),
            vec!["grok-voice-latest", "grok-voice-1.5"]
        );
        assert_eq!(
            parse_openai_style_models(xai_body, ProviderKind::XAIRealtime, "recognition").unwrap(),
            vec!["grok-voice-transcribe-2.0"]
        );
        assert_eq!(
            parse_openai_style_models(xai_body, ProviderKind::XAIRealtime, "sourceTranscription")
                .unwrap(),
            vec!["grok-transcribe"]
        );

        let gemini_body = br#"{"models":[
            {"name":"models/gemini-4-live-translate","supportedGenerationMethods":["bidiGenerateContent"]},
            {"name":"models/gemini-3.5-live-translate-preview","supportedGenerationMethods":["bidiGenerateContent"]},
            {"name":"models/gemini-3.5-transcribe-live","supportedGenerationMethods":["bidiGenerateContent"]},
            {"name":"models/gemini-unsupported-live-translate","supportedGenerationMethods":["generateContent"]},
            {"name":"models/gemini-3.5-transcribe","supportedGenerationMethods":["generateContent"]},
            {"name":"models/gemini-3.1-flash-live-preview","supportedGenerationMethods":["bidiGenerateContent"]},
            {"name":"models/gemini-2.5-flash-native-audio-latest","supportedGenerationMethods":["bidiGenerateContent"]},
            {"name":"models/gemini-live-duplex-1"},
            {"name":"models/gemini-transcribe-live-1","supportedGenerationMethods":["bidiGenerateContent"]},
            {"name":"models/gemini-2.5-pro","supportedGenerationMethods":["generateContent"]}
        ]}"#;
        assert_eq!(
            parse_gemini_models(&serde_json::from_slice(gemini_body).unwrap(), "translation")
                .unwrap(),
            vec![
                "gemini-4-live-translate",
                "gemini-3.5-live-translate-preview"
            ]
        );
        assert_eq!(
            parse_gemini_models(&serde_json::from_slice(gemini_body).unwrap(), "recognition")
                .unwrap(),
            vec!["gemini-3.5-transcribe-live", "gemini-transcribe-live-1"]
        );

        let router = parse_openrouter_realtime_models(
            br#"{"data":[
                {"id":"x-ai/grok-voice","input_modalities":[{"type":"audio"}],"output_modalities":[{"type":"audio"}],"endpoints":[{"protocol":"xai_realtime","event_schema":"openai_realtime"}]},
                {"id":"google/gemini-live-duplex-1","input_modalities":[{"type":"audio"}],"output_modalities":[{"type":"audio"}],"endpoints":[{"protocol":"gemini_live_duplex","event_schema":"openai_realtime"}]},
                {"id":"elevenlabs/realtime-v1-mini","input_modalities":[{"type":"audio"}],"output_modalities":[{"type":"audio"}],"endpoints":[{"protocol":"elevenlabs_realtime","event_schema":"openai_realtime"}]},
                {"id":"microsoft/realtime-flash-1","input_modalities":[{"type":"audio"}],"output_modalities":[{"type":"audio"}],"endpoints":[{"protocol":"azure_voice_live","event_schema":"openai_realtime"}]},
                {"id":"meta/muse-realtime-voice-1.0","input_modalities":[{"type":"audio"}],"output_modalities":[{"type":"audio"}],"endpoints":[{"protocol":"meta_realtime","event_schema":"openai_realtime"}]},
                {"id":"fish-audio/realtime-1-mini","input_modalities":[{"type":"audio"}],"output_modalities":[{"type":"audio"}],"endpoints":[{"protocol":"fish_audio_realtime","event_schema":"openai_realtime"}]},
                {"id":"openai/gpt-realtime-2.1","input_modalities":[{"type":"audio"}],"output_modalities":[{"type":"audio"}],"endpoints":[{"protocol":"openai_realtime","event_schema":"openai_realtime"}]},
                {"id":"openai/gpt-live-1.2","input_modalities":[{"type":"audio"}],"output_modalities":[{"type":"audio"}],"endpoints":[{"protocol":"openai_live","event_schema":"gpt_live"}]},
                {"id":"inworld/inworld-tts","input_modalities":[{"type":"text"}],"output_modalities":[{"type":"audio"}],"endpoints":[{"protocol":"xai_realtime","event_schema":"openai_realtime"}]}
            ]}"#,
        )
        .unwrap();
        assert_eq!(
            router,
            vec![
                "x-ai/grok-voice",
                "google/gemini-live-duplex-1",
                "elevenlabs/realtime-v1-mini"
            ]
        );

        let alibaba = parse_alibaba_models(
            br#"{"success":true,"output":{"total":3,"page_no":1,"page_size":100,"models":[{"model":"qwen3.8-livetranslate-flash-realtime","capabilities":["Realtime-Audio-Translate"]},{"model":"qwen-audio-3.0-asr-flash-streaming","capabilities":["Realtime-ASR"]},{"model":"qwen4-max","capabilities":["TG"]}]}}"#,
            "translation",
        )
        .unwrap();
        assert_eq!(alibaba.0, vec!["qwen3.8-livetranslate-flash-realtime"]);
    }

    #[tokio::test]
    async fn gemini_catalog_follows_page_tokens_without_repeating_or_losing_models() {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let server = tokio::spawn(async move {
            for (suffix, body) in [
                (
                    "",
                    r#"{"models":[{"name":"models/gemini-4-live-translate"}],"nextPageToken":"a+b"}"#,
                ),
                (
                    "&pageToken=a%2Bb",
                    r#"{"models":[{"name":"models/gemini-4-live-translate"},{"name":"models/gemini-3.5-live-translate-preview"}]}"#,
                ),
            ] {
                let (mut socket, _) = listener.accept().await.unwrap();
                let mut raw = Vec::new();
                while !raw.ends_with(b"\r\n\r\n") {
                    raw.push(socket.read_u8().await.unwrap());
                }
                let request = String::from_utf8(raw).unwrap();
                assert!(request.starts_with(&format!("GET /v1beta/models?pageSize=1000{suffix} ")));
                assert!(request.contains("x-goog-api-key: synthetic"));
                assert!(!request.contains("authorization:"));
                socket.write_all(format!("HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len()).as_bytes()).await.unwrap();
            }
        });
        let models = fetch_override_models(
            ProviderKind::GoogleGeminiLive,
            Some(&format!("http://{addr}")),
            "synthetic",
            "translation",
            &ProviderNetwork::default(),
        )
        .await
        .unwrap();
        server.await.unwrap();
        assert_eq!(
            models,
            [
                "gemini-4-live-translate",
                "gemini-3.5-live-translate-preview"
            ]
        );
    }

    #[test]
    fn rejects_unsupported_provider_slots_before_connecting() {
        for (provider, slot) in [
            (ProviderKind::GoogleGeminiLive, "sourceTranscription"),
            (ProviderKind::OpenAIRealtime, "qwenMt"),
            (ProviderKind::OpenRouterRealtime, "recognition"),
            (ProviderKind::AlibabaCloud, "sourceTranscription"),
        ] {
            assert_eq!(
                override_catalog_url(provider, None, slot),
                Err(SpeechModelCatalogError::UnsupportedProvider)
            );
        }
    }

    #[test]
    fn alibaba_catalog_lists_only_models_compatible_with_mimi_protocols() {
        let body = br#"{"success":true,"output":{"total":9,"page_no":1,"page_size":100,"models":[
            {"model":"qwen3.8-livetranslate-flash-realtime","capabilities":["Realtime-Audio-Translate"]},
            {"model":"qwen3.8-livetranslate-flash-realtime-2026-10-01","capabilities":["Realtime-Audio-Translate"]},
            {"model":"qwen3.5-livetranslate-flash-realtime","capabilities":["Realtime-Audio-Translate"]},
            {"model":"qwen3.5-livetranslate-flash-realtime-2026-05-19","capabilities":["Realtime-Audio-Translate"]},
            {"model":"qwen-audio-3.0-asr-flash-streaming","capabilities":["Realtime-ASR"]},
            {"model":"qwen-audio-3.1-asr-flash-streaming","capabilities":["Realtime-ASR"]},
            {"model":"qwen3-asr-flash-realtime","capabilities":["Realtime-ASR"]},
            {"model":"paraformer-realtime-v2","capabilities":["Realtime-ASR"]},
            {"model":"qwen4-max","capabilities":["TG"]},
            {"model":"qwen-mt-lite","capabilities":["TG"]},
            {"model":"qwen-mt-uni","capabilities":["Multimodal-Omni"]},
            {"model":"qwen-mt-image","capabilities":["IG"]}
        ]}}"#;
        let (translation, ..) = parse_alibaba_models(body, "translation").unwrap();
        assert_eq!(
            translation,
            vec![
                "qwen3.8-livetranslate-flash-realtime",
                "qwen3.8-livetranslate-flash-realtime-2026-10-01"
            ]
        );
        let (recognition, ..) = parse_alibaba_models(body, "recognition").unwrap();
        assert_eq!(
            recognition,
            vec![
                "qwen-audio-3.0-asr-flash-streaming",
                "qwen-audio-3.1-asr-flash-streaming"
            ]
        );
        let (qwen_mt, ..) = parse_alibaba_models(body, "qwenMt").unwrap();
        assert_eq!(qwen_mt, vec!["qwen-mt-lite"]);
        assert_eq!(
            override_catalog_url(ProviderKind::DeepLX, None, "recognition")
                .unwrap()
                .as_str(),
            "https://dashscope.aliyuncs.com/api/v1/models"
        );
        assert_eq!(
            override_catalog_url(ProviderKind::DeepLX, None, "translation"),
            Err(SpeechModelCatalogError::UnsupportedProvider)
        );
    }

    #[tokio::test]
    async fn override_catalog_forwards_auth_only_to_the_provider_models_endpoint() {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let server = tokio::spawn(async move {
            let (mut socket, _) = listener.accept().await.unwrap();
            let mut raw = Vec::new();
            let mut buffer = [0u8; 2048];
            loop {
                let read = socket.read(&mut buffer).await.unwrap();
                assert!(read > 0);
                raw.extend_from_slice(&buffer[..read]);
                if raw.windows(4).any(|part| part == b"\r\n\r\n") {
                    break;
                }
            }
            let request = String::from_utf8_lossy(&raw).to_ascii_lowercase();
            assert!(request.contains("get /v1/models"), "{request}");
            assert!(
                request.contains("authorization: bearer synthetic-key"),
                "{request}"
            );
            let body = r#"{"data":[{"id":"gpt-realtime-translate"},{"id":"gpt-live-transcribe"}]}"#;
            socket
                .write_all(
                    format!(
                        "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                        body.len(),
                        body
                    )
                    .as_bytes(),
                )
                .await
                .unwrap();
        });
        let models = fetch_override_models(
            ProviderKind::OpenAIRealtime,
            Some(&format!("http://{addr}/v1")),
            "synthetic-key",
            "translation",
            &ProviderNetwork::default(),
        )
        .await
        .unwrap();
        assert_eq!(models, vec!["gpt-realtime-translate"]);
        server.await.unwrap();
    }
}
