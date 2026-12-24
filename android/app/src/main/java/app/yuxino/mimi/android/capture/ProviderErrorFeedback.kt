package app.yuxino.mimi.android.capture

import app.yuxino.mimi.android.R
import app.yuxino.mimi.android.provider.CREDENTIAL_AUTHENTICATION_FAILED

/** Provider messages are deliberately excluded from user-facing feedback. */
internal fun providerErrorMessageResource(code: String): Int =
    knownProviderErrorResource(code) ?: R.string.capture_failed

/** Catalog, connection check and runtime share the same fixed, content-free remedies. */
internal fun knownProviderErrorResource(code: String): Int? = when (code) {
    "custom_speech_rate_limited", "translation_rate_limited" -> R.string.speech_rate_limited
    "custom_speech_quota_exhausted", "service_quota_exhausted", "translation_quota_exhausted" -> R.string.speech_quota_exhausted
    "provider_permission_denied" -> R.string.provider_permission_denied
    "provider_region_unsupported" -> R.string.provider_region_unsupported
    "provider_model_unavailable" -> R.string.provider_model_unavailable
    "provider_timeout" -> R.string.provider_timeout
    "provider_unreachable" -> R.string.provider_unreachable
    CREDENTIAL_AUTHENTICATION_FAILED -> R.string.service_authentication_failed
    "openrouter_scribe_permission_denied" -> R.string.openrouter_scribe_permission_denied
    "openrouter_scribe_quota_exhausted" -> R.string.openrouter_scribe_quota_exhausted
    "openrouter_scribe_rate_limited", "openrouter_scribe_retry_later" -> R.string.openrouter_scribe_rate_limited
    "openai_realtime_setup_expired", "openai_realtime_session_expired" -> R.string.openai_realtime_session_expired
    "openai_realtime_permission_denied" -> R.string.openai_realtime_permission_denied
    "openai_realtime_quota_exhausted" -> R.string.openai_realtime_quota_exhausted
    "openai_realtime_rate_limited" -> R.string.openai_realtime_rate_limited
    "openai_realtime_model_unavailable" -> R.string.openai_realtime_model_unavailable
    "openai_realtime_invalid_request" -> R.string.openai_realtime_invalid_request
    "openai_realtime_service_error", "openai_realtime_service_unavailable" -> R.string.openai_realtime_service_error
    "tencent_configuration_rejected" -> R.string.tencent_configuration_rejected
    "tencent_service_activation_required" -> R.string.tencent_service_activation_required
    "tencent_quota_exhausted" -> R.string.tencent_quota_exhausted
    "tencent_capacity_exceeded" -> R.string.tencent_capacity_exceeded
    "tencent_provider_rejected" -> R.string.tencent_provider_rejected
    else -> null
}
