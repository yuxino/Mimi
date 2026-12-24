//! Finite OpenAI-compatible rejection vocabulary shared by speech, text and
//! realtime. Never classify by substring, explanation, transcript or parameter.
use serde_json::Value;

pub(crate) const MAX_ERROR_BYTES: usize = 16 * 1024;

#[derive(Debug, Clone, Copy, PartialEq, Eq, thiserror::Error)]
pub enum AccessFailure {
    #[error("provider_permission_denied")]
    Permission,
    #[error("provider_region_unsupported")]
    Region,
    #[error("provider_model_unavailable")]
    Model,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Rejection {
    Authentication,
    Access(AccessFailure),
    Quota,
    RateLimited,
}

impl AccessFailure {
    pub(crate) fn label(self) -> &'static str {
        match self {
            Self::Permission => "provider_permission_denied",
            Self::Region => "provider_region_unsupported",
            Self::Model => "provider_model_unavailable",
        }
    }
}
impl Rejection {
    pub(crate) fn from_error(error: &Value) -> Option<Self> {
        // A specific code beats the broader error type. Some services omit
        // code entirely or explicitly return null for insufficient_quota.
        let code = error.get("code").and_then(Value::as_str);
        let kind = error.get("type").and_then(Value::as_str);
        code.and_then(Self::known)
            .or_else(|| kind.and_then(Self::known))
    }

    fn known(value: &str) -> Option<Self> {
        Some(match value {
            "invalid_api_key" | "authentication_error" | "unauthorized" => Self::Authentication,
            "authorization_error" | "permission_denied" | "forbidden" => {
                Self::Access(AccessFailure::Permission)
            }
            "unsupported_country_region_territory" => Self::Access(AccessFailure::Region),
            "model_not_found" => Self::Access(AccessFailure::Model),
            "insufficient_quota"
            | "billing_hard_limit_reached"
            | "credit_balance_exhausted"
            | "organization_spend_limit_exceeded"
            | "project_spend_limit_exceeded"
            | "organization_usage_limit_exceeded" => Self::Quota,
            "rate_limit_exceeded" | "slow_down" | "rate_limit_error" => Self::RateLimited,
            _ => return None,
        })
    }

    pub(crate) fn from_body(bytes: &[u8]) -> Option<Self> {
        if bytes.len() > MAX_ERROR_BYTES {
            return None;
        }
        let body: Value = serde_json::from_slice(bytes).ok()?;
        Self::from_error(body.get("error")?)
    }

    pub(crate) fn http(status: u16, bytes: &[u8]) -> Option<Self> {
        match status {
            401 => Some(Self::Authentication),
            402 => Some(Self::Quota),
            // Generic 429 is not evidence of an unpaid account. Conversely,
            // an explicit billing rejection must never enter a retry loop.
            429 => Some(match Self::from_body(bytes) {
                Some(Self::Quota) => Self::Quota,
                _ => Self::RateLimited,
            }),
            403 => Some(match Self::from_body(bytes) {
                Some(failure @ (Self::Access(_) | Self::Quota)) => failure,
                _ => Self::Access(AccessFailure::Permission),
            }),
            400 | 404 => Self::from_body(bytes),
            _ => None,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn exact_codes_only_and_bounded_fallbacks() {
        for body in [
            json!({"error":{"code":"insufficient_quota","type":"rate_limit_error"}}),
            json!({"error":{"type":"insufficient_quota","code":null}}),
            json!({"error":{"code":"billing_hard_limit_reached"}}),
        ] {
            let bytes = body.to_string();
            assert_eq!(
                Rejection::http(429, bytes.as_bytes()),
                Some(Rejection::Quota)
            );
            assert_eq!(
                Rejection::http(401, bytes.as_bytes()),
                Some(Rejection::Authentication)
            );
        }
        for body in [
            json!({"error":{"message":"insufficient_quota","param":"insufficient_quota"}}),
            json!({"error":{"code":"insufficient_quota SYNTHETIC"}}),
            json!({"error":{"code":["insufficient_quota"]}}),
            json!({"code":"insufficient_quota"}),
            json!({"error":{"code":"rate_limit_exceeded","type":"insufficient_quota"}}),
            json!({"error":{"code":"insufficient_quota","message":"x".repeat(MAX_ERROR_BYTES)}}),
        ] {
            assert_eq!(
                Rejection::http(429, body.to_string().as_bytes()),
                Some(Rejection::RateLimited)
            );
        }
        assert_eq!(
            Rejection::http(403, b"<html>insufficient_quota"),
            Some(Rejection::Access(AccessFailure::Permission))
        );
        assert_eq!(Rejection::http(404, b"model_not_found"), None);
    }

    #[test]
    fn speech_realtime_and_translation_share_only_structured_rejections() {
        use crate::core::protocols::realtime::openai_realtime::OpenAIRealtimeFailure;
        use crate::core::protocols::recognition::custom_speech::{decode, ServerEvent};
        use crate::core::protocols::translation::openai_compatible;
        for (code, expected) in [
            (
                "unsupported_country_region_territory",
                Rejection::Access(AccessFailure::Region),
            ),
            ("model_not_found", Rejection::Access(AccessFailure::Model)),
            ("forbidden", Rejection::Access(AccessFailure::Permission)),
            ("insufficient_quota", Rejection::Quota),
            ("rate_limit_exceeded", Rejection::RateLimited),
            ("invalid_api_key", Rejection::Authentication),
        ] {
            let event = json!({"type":"conversation.item.input_audio_transcription.failed","error":{"code":code,"message":"SYNTHETIC"}});
            let bytes = event.to_string();
            assert_eq!(
                decode(&bytes).unwrap(),
                ServerEvent::ProviderRejected(expected)
            );
            assert_eq!(
                OpenAIRealtimeFailure::from_error(&event["error"]),
                OpenAIRealtimeFailure::from(expected)
            );
            let err = openai_compatible::decode(bytes.as_bytes()).unwrap_err();
            assert_eq!(err.retryable(), expected == Rejection::RateLimited);
            assert!(!format!("{err} {err:?}").contains("SYNTHETIC"));
        }
    }
}
