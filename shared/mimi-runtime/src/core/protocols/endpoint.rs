//! Local transport exceptions for native platform adapters.

#[derive(Clone, Copy)]
pub enum HttpEndpointPolicy {
    /// The provider runtime's existing native-platform transport policy.
    Runtime,
    /// Android settings require a separate, explicit cleartext opt-in. This is
    /// an adapter policy, including when that adapter is tested through host JNI.
    Android { allow_local_http: bool },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HttpEndpointError {
    Invalid,
    HttpsRequired,
}

/// One URL parser and API-path completion rule for both text protocols and
/// native configuration validation. Platform policy never changes the parser.
pub fn normalize_http_endpoint(
    value: &str,
    suffix: &str,
    policy: HttpEndpointPolicy,
) -> Result<url::Url, HttpEndpointError> {
    use HttpEndpointError::{HttpsRequired, Invalid};
    if value.len() > 2048 || value.chars().any(char::is_control) {
        return Err(Invalid);
    }
    let input = value.trim();
    let android = matches!(policy, HttpEndpointPolicy::Android { .. });
    // Preserve the Android editor's explicit URL shape. URL parsers otherwise
    // repair missing slashes, backslashes and an empty user-info component.
    if android
        && (!(input.starts_with("https://") || input.starts_with("http://"))
            || input.contains('\\')
            || input
                .split_once("://")
                .is_some_and(|(_, rest)| rest.split('/').next().unwrap_or("").contains('@')))
    {
        return Err(Invalid);
    }
    let mut url = url::Url::parse(input).map_err(|_| Invalid)?;
    if !matches!(url.scheme(), "http" | "https")
        || url.host_str().is_none()
        || !url.username().is_empty()
        || url.password().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
        || (android && url.port() == Some(0))
    {
        return Err(Invalid);
    }
    let local = match policy {
        HttpEndpointPolicy::Runtime => endpoint_host_is_local(url.host_str()),
        HttpEndpointPolicy::Android { allow_local_http } => {
            let host = android_input_host(input)?;
            allow_local_http
                && matches!(
                    host.as_str(),
                    "localhost" | "127.0.0.1" | "[::1]" | "10.0.2.2"
                )
        }
    };
    if url.scheme() == "http" && !local {
        return Err(HttpsRequired);
    }
    let path = url.path().trim_end_matches('/');
    let completed = if path.ends_with(suffix) {
        path.to_owned()
    } else {
        format!("{path}{suffix}")
    };
    url.set_path(&completed);
    Ok(url)
}

/// Optional custom base endpoint for built-in cloud services (reverse proxy or
/// compatible gateway). Accepts `https://` / `wss://`, and `http://` / `ws://`
/// on local loopback only. Never permits embedded credentials, query or fragment.
pub fn normalize_speech_endpoint_override(
    raw: Option<&str>,
) -> Result<Option<String>, HttpEndpointError> {
    normalize_speech_endpoint_override_with_policy(raw, HttpEndpointPolicy::Runtime)
}

pub fn normalize_speech_endpoint_override_with_policy(
    raw: Option<&str>,
    policy: HttpEndpointPolicy,
) -> Result<Option<String>, HttpEndpointError> {
    let Some(value) = raw else {
        return Ok(None);
    };
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Ok(None);
    }
    let url = parse_base_endpoint(trimmed, policy)?;
    let mut canonical = url.to_string();
    if url.path() == "/" {
        canonical = canonical.trim_end_matches('/').to_owned();
    }
    Ok(Some(canonical))
}

/// Resolve a WebSocket endpoint from an optional custom base URL. When absent,
/// falls back to the built-in official URL. When present, upgrades `https`->`wss`
/// and `http`->`ws` and appends `default_path` without duplicating version prefixes.
pub fn resolve_ws_endpoint(
    override_base: Option<&str>,
    default_url: &str,
    default_path: &str,
    dedup_prefixes: &[&str],
) -> Result<url::Url, HttpEndpointError> {
    let Some(base) = override_base.map(str::trim).filter(|s| !s.is_empty()) else {
        return url::Url::parse(default_url).map_err(|_| HttpEndpointError::Invalid);
    };
    let mut url = parse_base_endpoint(base, HttpEndpointPolicy::Runtime)?;
    let ws_scheme = match url.scheme() {
        "https" | "wss" => "wss",
        "http" | "ws" => "ws",
        _ => return Err(HttpEndpointError::Invalid),
    };
    url.set_scheme(ws_scheme)
        .map_err(|_| HttpEndpointError::Invalid)?;
    let completed = complete_api_path(url.path(), default_path, dedup_prefixes);
    url.set_path(&completed);
    Ok(url)
}

/// Resolve an HTTP endpoint from an optional custom base URL. When absent, falls
/// back to the built-in official URL. When present, maps `wss`->`https` and
/// `ws`->`http` and appends `default_path` without duplicating version prefixes.
pub fn resolve_http_endpoint(
    override_base: Option<&str>,
    default_url: &str,
    default_path: &str,
    dedup_prefixes: &[&str],
) -> Result<url::Url, HttpEndpointError> {
    let Some(base) = override_base.map(str::trim).filter(|s| !s.is_empty()) else {
        return url::Url::parse(default_url).map_err(|_| HttpEndpointError::Invalid);
    };
    let mut url = parse_base_endpoint(base, HttpEndpointPolicy::Runtime)?;
    let http_scheme = match url.scheme() {
        "https" | "wss" => "https",
        "http" | "ws" => "http",
        _ => return Err(HttpEndpointError::Invalid),
    };
    url.set_scheme(http_scheme)
        .map_err(|_| HttpEndpointError::Invalid)?;
    let completed = complete_api_path(url.path(), default_path, dedup_prefixes);
    url.set_path(&completed);
    Ok(url)
}

fn parse_base_endpoint(
    input: &str,
    policy: HttpEndpointPolicy,
) -> Result<url::Url, HttpEndpointError> {
    use HttpEndpointError::{HttpsRequired, Invalid};
    if input.len() > 2048 || input.chars().any(char::is_control) {
        return Err(Invalid);
    }
    let android = matches!(policy, HttpEndpointPolicy::Android { .. });
    if android
        && (!(input.starts_with("https://")
            || input.starts_with("http://")
            || input.starts_with("wss://")
            || input.starts_with("ws://"))
            || input.contains('\\')
            || input.split_once("://").is_some_and(|(_, rest)| {
                let authority = rest.split('/').next().unwrap_or_default();
                authority.is_empty() || authority.contains('@')
            }))
    {
        return Err(Invalid);
    }
    let mut url = url::Url::parse(input).map_err(|_| Invalid)?;
    if !matches!(url.scheme(), "http" | "https" | "ws" | "wss")
        || url.host_str().is_none()
        || !url.username().is_empty()
        || url.password().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
        || (android && url.port() == Some(0))
    {
        return Err(Invalid);
    }
    let local = match policy {
        HttpEndpointPolicy::Runtime => endpoint_host_is_local(url.host_str()),
        HttpEndpointPolicy::Android { allow_local_http } => {
            let host = android_input_host(input)?;
            allow_local_http && matches!(host.as_str(), "localhost" | "127.0.0.1" | "[::1]")
        }
    };
    if matches!(url.scheme(), "http" | "ws") && !local {
        return Err(HttpsRequired);
    }
    let trimmed_path = url.path().trim_end_matches('/').to_owned();
    url.set_path(&trimmed_path);
    Ok(url)
}

fn complete_api_path(current_path: &str, default_path: &str, dedup_prefixes: &[&str]) -> String {
    let base = current_path.trim_end_matches('/');
    if base.ends_with(default_path) {
        return base.to_owned();
    }
    // A complete Alibaba WebSocket URL also supplies the regional authority
    // and gateway prefix for the other stages of that same profile.
    if matches!(
        default_path,
        "/api-ws/v1/realtime"
            | "/api-ws/v1/inference"
            | "/compatible-mode/v1/chat/completions"
            | "/api/v1/models"
    ) {
        if let Some(prefix) = base
            .strip_suffix("/api-ws/v1/realtime")
            .or_else(|| base.strip_suffix("/api-ws/v1/inference"))
        {
            return format!("{prefix}{default_path}");
        }
    }
    for prefix in dedup_prefixes {
        if !(base == *prefix || base.ends_with(prefix)) {
            continue;
        }
        if let Some(idx) = default_path.find(prefix) {
            let after = &default_path[idx + prefix.len()..];
            if after.is_empty() || after.starts_with('/') {
                return format!("{base}{after}");
            }
        }
    }
    format!("{base}{default_path}")
}

/// Compare the host *before* WHATWG numeric-IPv4 repair. Android historically
/// allowed literal loopback hosts, not decimal, octal or shortened IP aliases.
/// IDNA and percent decoding still accept the same Unicode/encoded spellings.
fn android_input_host(input: &str) -> Result<String, HttpEndpointError> {
    use HttpEndpointError::Invalid;
    let authority = input
        .split_once("://")
        .ok_or(Invalid)?
        .1
        // Both URL parsers accept extra authority slashes. Skip only those;
        // numeric hosts must still be checked before WHATWG IPv4 repair.
        .trim_start_matches('/')
        .split(['/', '?', '#'])
        .next()
        .ok_or(Invalid)?;
    if let Some(rest) = authority.strip_prefix('[') {
        let host = rest.split_once(']').ok_or(Invalid)?.0;
        let address: std::net::Ipv6Addr = host.parse().map_err(|_| Invalid)?;
        return Ok(format!("[{address}]"));
    }
    let host = authority.split(':').next().ok_or(Invalid)?;
    let decoded = percent_encoding::percent_decode_str(host)
        .decode_utf8()
        .map_err(|_| Invalid)?;
    idna::domain_to_ascii(&decoded).map_err(|_| Invalid)
}

/// Android's emulator maps the host machine's loopback to 10.0.2.2. Actual
/// cleartext permission is still checked by the Android platform adapter.
pub fn endpoint_host_is_local(host: Option<&str>) -> bool {
    matches!(host, Some("localhost" | "127.0.0.1" | "[::1]"))
        || (cfg!(target_os = "android") && host == Some("10.0.2.2"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn android_endpoint_contracts_preserve_native_transport_and_input_rules() {
        let contract: serde_json::Value = serde_json::from_str(include_str!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../translation-contracts.json"
        )))
        .unwrap();
        for case in contract["androidEndpoints"].as_array().unwrap() {
            let policy = HttpEndpointPolicy::Android {
                allow_local_http: case["allowLocalHttp"].as_bool().unwrap(),
            };
            let input = case["input"].as_str().unwrap();
            let result = if case["route"] == "deepLX" {
                crate::core::protocols::translation::deeplx::endpoint_with_policy(input, policy)
            } else {
                crate::core::protocols::translation::openai_compatible::endpoint_with_policy(
                    input, policy,
                )
            };
            if let Some(expected) = case["expected"].as_str() {
                assert_eq!(result.unwrap().as_str(), expected, "{}", case["id"]);
            } else {
                let expected = if case["error"] == "translation_https_required" {
                    HttpEndpointError::HttpsRequired
                } else {
                    HttpEndpointError::Invalid
                };
                assert_eq!(result, Err(expected), "{}", case["id"]);
            }
            if case["runtimeAligned"] == true {
                let runtime = if case["route"] == "deepLX" {
                    crate::core::protocols::translation::deeplx::endpoint(input).ok()
                } else {
                    crate::core::protocols::translation::openai_compatible::endpoint(input).ok()
                };
                assert_eq!(
                    runtime.as_ref().map(url::Url::as_str),
                    case["expected"].as_str(),
                    "runtime: {}",
                    case["id"]
                );
            }
        }
    }

    #[test]
    fn native_editor_policy_does_not_change_runtime_url_normalization() {
        for input in [
            "https:example.test/v1",
            "https://@example.test/v1",
            "https://example.test\\v1",
        ] {
            assert!(
                crate::core::protocols::translation::openai_compatible::endpoint(input).is_ok()
            );
            assert_eq!(
                normalize_http_endpoint(
                    input,
                    "/chat/completions",
                    HttpEndpointPolicy::Android {
                        allow_local_http: true
                    }
                ),
                Err(HttpEndpointError::Invalid)
            );
        }
        assert_eq!(
            crate::core::protocols::translation::openai_compatible::endpoint("http://10.0.2.2/v1")
                .is_ok(),
            cfg!(target_os = "android")
        );
    }

    #[test]
    fn local_exception_is_exact_and_the_emulator_exception_is_android_only() {
        for host in ["localhost", "127.0.0.1", "[::1]"] {
            assert!(endpoint_host_is_local(Some(host)));
        }
        assert_eq!(
            endpoint_host_is_local(Some("10.0.2.2")),
            cfg!(target_os = "android")
        );
        for host in [
            None,
            Some("localhost.example.com"),
            Some("127.0.0.2"),
            Some("192.168.1.1"),
            Some("example.com"),
        ] {
            assert!(!endpoint_host_is_local(host));
        }
    }

    #[test]
    fn custom_speech_base_endpoints_normalize_and_complete_paths_without_duplication() {
        assert_eq!(normalize_speech_endpoint_override(None), Ok(None));
        assert_eq!(normalize_speech_endpoint_override(Some("   ")), Ok(None));
        assert_eq!(
            normalize_speech_endpoint_override(Some(" https://relay.example.com/ ")),
            Ok(Some("https://relay.example.com".into()))
        );
        assert_eq!(
            normalize_speech_endpoint_override(Some("https://relay.example.com/proxy/v1/")),
            Ok(Some("https://relay.example.com/proxy/v1".into()))
        );
        assert_eq!(
            normalize_speech_endpoint_override(Some("http://127.0.0.1:8080/v1")),
            Ok(Some("http://127.0.0.1:8080/v1".into()))
        );
        assert_eq!(
            normalize_speech_endpoint_override(Some("ws://[::1]:8080/v1")),
            Ok(Some("ws://[::1]:8080/v1".into()))
        );
        assert_eq!(
            normalize_speech_endpoint_override(Some("http://relay.example.com/v1")),
            Err(HttpEndpointError::HttpsRequired)
        );
        assert_eq!(
            normalize_speech_endpoint_override(Some("ws://relay.example.com/v1")),
            Err(HttpEndpointError::HttpsRequired)
        );
        for invalid in [
            "https://user:pass@relay.example.com",
            "https://relay.example.com/v1?key=1",
            "https://relay.example.com/v1#frag",
            "ftp://relay.example.com",
            "https://relay.example.com\n/v1",
        ] {
            assert_eq!(
                normalize_speech_endpoint_override(Some(invalid)),
                Err(HttpEndpointError::Invalid),
                "expected invalid for {invalid}"
            );
        }

        // OpenAI simultaneous & ASR path completion
        for (base, expected) in [
            (None, "wss://api.openai.com/v1/realtime/translations"),
            (
                Some("https://relay.example.com"),
                "wss://relay.example.com/v1/realtime/translations",
            ),
            (
                Some("https://relay.example.com/v1"),
                "wss://relay.example.com/v1/realtime/translations",
            ),
            (
                Some("https://relay.example.com/proxy/v1/"),
                "wss://relay.example.com/proxy/v1/realtime/translations",
            ),
            (
                Some("wss://relay.example.com/v1/realtime/translations"),
                "wss://relay.example.com/v1/realtime/translations",
            ),
            (
                Some("http://127.0.0.1:8787/v1"),
                "ws://127.0.0.1:8787/v1/realtime/translations",
            ),
        ] {
            assert_eq!(
                resolve_ws_endpoint(
                    base,
                    "wss://api.openai.com/v1/realtime/translations",
                    "/v1/realtime/translations",
                    &["/v1"],
                )
                .unwrap()
                .as_str(),
                expected
            );
        }

        // Gemini Bidi path completion
        assert_eq!(
            resolve_ws_endpoint(
                Some("https://gemini.proxy.example/edge"),
                "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent",
                "/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent",
                &["/ws"],
            )
            .unwrap()
            .as_str(),
            "wss://gemini.proxy.example/edge/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent"
        );

        // Alibaba HTTP Qwen-MT resolution from https or wss base
        assert_eq!(
            resolve_http_endpoint(
                Some("wss://dashscope-intl.aliyuncs.com"),
                "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
                "/compatible-mode/v1/chat/completions",
                &["/compatible-mode/v1", "/v1"],
            )
            .unwrap()
            .as_str(),
            "https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions"
        );
        assert_eq!(
            resolve_http_endpoint(
                Some("https://proxy.example.com/v1"),
                "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
                "/compatible-mode/v1/chat/completions",
                &["/compatible-mode/v1", "/v1"],
            )
            .unwrap()
            .as_str(),
            "https://proxy.example.com/v1/chat/completions"
        );
    }
}
