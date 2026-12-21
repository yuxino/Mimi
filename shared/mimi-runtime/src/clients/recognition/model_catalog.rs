//! Bounded model discovery for OpenAI-compatible HTTP speech recognition.

use crate::clients::transport::provider_network::ProviderNetwork;
use crate::core::protocols::recognition::openai_http_asr;
use crate::core::protocols::recognition::openai_http_asr::MAX_MODEL_CATALOG_BYTES;
use futures_util::StreamExt;
use std::time::Duration;

const MODEL_CATALOG_TIMEOUT: Duration = Duration::from_secs(12);

#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
pub enum SpeechModelCatalogError {
    #[error("custom_speech_endpoint_invalid")]
    InvalidEndpoint,
    #[error("custom_speech_authentication_failed")]
    AuthenticationFailed,
    #[error("custom_speech_quota_exhausted")]
    QuotaExhausted,
    #[error("custom_speech_rate_limited")]
    RateLimited,
    #[error("custom_speech_unreachable")]
    Unreachable,
    #[error("custom_speech_setup_timeout")]
    SetupTimeout,
    #[error("custom_speech_session_rejected")]
    SessionRejected,
    #[error("custom_speech_model_catalog_invalid")]
    InvalidResponse,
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
    let client = network
        .http_client_builder(&url)
        .map_err(|_| SpeechModelCatalogError::Unreachable)?
        .build()
        .map_err(|_| SpeechModelCatalogError::Unreachable)?;
    let mut request = client.get(url).timeout(MODEL_CATALOG_TIMEOUT);
    if !api_key.is_empty() {
        request = request.bearer_auth(api_key);
    }
    let response = request.send().await.map_err(transport_error)?;
    match response.status().as_u16() {
        200..=299 => {}
        401 | 403 => return Err(SpeechModelCatalogError::AuthenticationFailed),
        402 => return Err(SpeechModelCatalogError::QuotaExhausted),
        408 | 504 => return Err(SpeechModelCatalogError::SetupTimeout),
        429 => return Err(SpeechModelCatalogError::RateLimited),
        _ => return Err(SpeechModelCatalogError::SessionRejected),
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
    openai_http_asr::parse_model_catalog(&endpoint, &bytes)
        .map_err(|_| SpeechModelCatalogError::InvalidResponse)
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
    async fn catalog_follows_the_selected_proxy_and_maps_status_without_reading_errors() {
        use crate::core::services::network_proxy::{ProxyConfig, ProxyMode};
        use SpeechModelCatalogError::*;
        for (status, expected) in [
            (401, AuthenticationFailed),
            (402, QuotaExhausted),
            (403, AuthenticationFailed),
            (408, SetupTimeout),
            (429, RateLimited),
            (504, SetupTimeout),
            (302, SessionRejected),
            (500, SessionRejected),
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
                socket.write_all(format!("HTTP/1.1 {status} Test\r\nLocation: http://localhost:1/\r\nContent-Length: 6\r\n\r\nopaque").as_bytes()).await.unwrap();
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
}
