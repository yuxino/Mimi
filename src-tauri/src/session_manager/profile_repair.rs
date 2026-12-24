//! Retire a failed session only after a successful write that could repair it.
use super::SessionManager;
use crate::core::lifecycle::session::TranslationSessionController;
use crate::core::models::SessionStatus;
use crate::core::protocols::recognition::audio3;
use crate::core::services::credentials::{ProviderCredentials, ProviderCredentialsError};
use crate::core::services::provider::ProviderKind;
use mimi_runtime::core::lifecycle::recovery::NO_GENERATION;
use std::sync::atomic::Ordering;
use std::sync::Arc;

/// These fixed application errors cannot improve through automatic reconnect.
/// Starting again is an explicit user action after authorization or system stop.
pub(super) fn configuration_failure_requires_repair(error: &str) -> bool {
    audio3::failure_requires_configuration(error) || apple_translation_failure(error)
}

fn apple_translation_failure(error: &str) -> bool {
    matches!(
        error,
        "apple_translation_unavailable"
            | "apple_translation_assets_missing"
            | "apple_translation_language_unsupported"
            | "apple_translation_invalid_input"
    )
}

// Repairing the active credentials or leaving that profile retires these
// errors. A language change, proxy edit or unrelated profile write cannot.
fn speech_credential_failure(provider: ProviderKind, error: &str) -> bool {
    matches!(
        error,
        "custom_speech_authentication_failed"
            | "custom_speech_credentials_missing"
            | "gemini_transcribe_credentials_missing"
            | "gemini_transcribe_authentication_failed"
            | "xai_stt_credentials_missing"
            | "xai_stt_authentication_failed"
            | "openrouter_scribe_credentials_missing"
            | "openrouter_scribe_authentication_failed"
            | "Add an Alibaba Cloud Model Studio API key in Settings."
            | "Add an OpenAI API key in Settings."
            | "Add a Google Gemini API key in Settings."
            | "Add an Azure OpenAI API key in Settings."
            | "Add an xAI API key in Settings."
            | "Add a Tencent Cloud AppID, SecretID, and SecretKey in Settings."
            | "Add a Baidu Cloud AppID and AppKey in Settings."
            | "Add a Volcano Engine API key in Settings."
    ) || error == ProviderCredentialsError::Missing(provider).to_string()
}

/// Exact quota labels still permit a manual retry on the same profile.
/// Never dismiss them just because a credential or a language was saved.
fn profile_quota_failure(error: &str) -> bool {
    matches!(
        error,
        "openai_realtime_quota_exhausted"
            | "custom_speech_quota_exhausted"
            | "translation_quota_exhausted"
            | "openrouter_scribe_quota_exhausted"
            | "tencent_quota_exhausted"
    )
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum CredentialScope {
    Speech,
    Text,
    Both,
}

#[derive(Clone, Copy)]
pub(super) enum Repair {
    Configuration,
    Credentials(ProviderKind, CredentialScope),
    ReplaceProfile(ProviderKind),
}

/// Only eligible errors can be captured. Callers carry this opaque value
/// through the guarded write, then retire it only after a successful commit.
pub(crate) struct RepairFailure {
    epoch: u64,
    error: String,
}

impl Repair {
    pub(super) fn profile_selection(replacing: bool, previous: ProviderKind) -> Self {
        if replacing {
            Self::ReplaceProfile(previous)
        } else {
            Self::Configuration
        }
    }

    // Mirror settings_store::credentials::mutations. An empty ASR field on
    // a text update reuses the saved key. No secret is read back or retained.
    pub(super) fn credentials(provider: ProviderKind, request: &ProviderCredentials) -> Self {
        let scope = match request {
            ProviderCredentials::AlibabaTranslation {
                api_key: asr_api_key,
                ..
            }
            | ProviderCredentials::OpenAICompatible { asr_api_key, .. }
            | ProviderCredentials::ChatMock { asr_api_key, .. }
            | ProviderCredentials::DeepL { asr_api_key, .. }
            | ProviderCredentials::DeepLX { asr_api_key, .. } => {
                if asr_api_key.trim().is_empty() {
                    CredentialScope::Text
                } else {
                    CredentialScope::Both
                }
            }
            _ => CredentialScope::Speech,
        };
        Self::Credentials(provider, scope)
    }

    fn accepts(self, error: &str) -> bool {
        let (provider, scope) = match self {
            Self::Configuration => return configuration_failure_requires_repair(error),
            Self::ReplaceProfile(_) if profile_quota_failure(error) => return true,
            Self::ReplaceProfile(previous) => (previous, CredentialScope::Both),
            Self::Credentials(provider, scope) => (provider, scope),
        };
        // Normalized authentication errors carry no stage. Keep their
        // existing explicit-save semantics without guessing the source.
        if error == "credential_authentication_failed" {
            return true;
        }
        if error == "text_translation_credentials_missing" || apple_translation_failure(error) {
            return scope != CredentialScope::Speech;
        }
        scope != CredentialScope::Text
            && (audio3::failure_requires_configuration(error)
                || speech_credential_failure(provider, error))
    }

    pub(super) fn snapshot(
        self,
        status: &SessionStatus,
        epoch: u64,
        generation: u64,
    ) -> Option<RepairFailure> {
        let SessionStatus::Error(error) = status else {
            return None;
        };
        if generation != NO_GENERATION {
            return None;
        }
        self.accepts(error).then(|| RepairFailure {
            epoch,
            error: error.clone(),
        })
    }
}

/// A successful repair may retire only the error observed before that write.
pub(super) fn clear_stale_configuration_error(
    controller: &mut TranslationSessionController,
    expected: Option<&RepairFailure>,
    current_epoch: u64,
    changed: bool,
) -> bool {
    let Some(RepairFailure { epoch, error }) = expected else {
        return false;
    };
    if !changed
        || *epoch != current_epoch
        || controller.state.status != SessionStatus::Error(error.clone())
    {
        return false;
    }
    controller.did_stop();
    true
}

impl SessionManager {
    /// Called under the settings mutation guard before a persisted repair.
    pub fn configuration_failure_snapshot(&self) -> Option<RepairFailure> {
        self.repair_failure_snapshot(Repair::Configuration)
    }

    pub fn credential_failure_snapshot(
        &self,
        provider: ProviderKind,
        request: &ProviderCredentials,
    ) -> Option<RepairFailure> {
        self.repair_failure_snapshot(Repair::credentials(provider, request))
    }

    pub fn profile_selection_failure_snapshot(
        &self,
        replacing: bool,
        previous: ProviderKind,
    ) -> Option<RepairFailure> {
        self.repair_failure_snapshot(Repair::profile_selection(replacing, previous))
    }

    fn repair_failure_snapshot(&self, operation: Repair) -> Option<RepairFailure> {
        let controller = self.controller.lock().unwrap();
        operation.snapshot(
            &controller.state.status,
            self.lifecycle_sequence.load(Ordering::SeqCst),
            self.active_generation.load(Ordering::SeqCst),
        )
    }

    /// Does not start capture, erase subtitles or clear a newer session's error.
    pub fn configuration_saved(self: &Arc<Self>, expected: Option<RepairFailure>, changed: bool) {
        let cleared = {
            let _transition = self.generation_transition.lock().unwrap();
            if self.active_generation.load(Ordering::SeqCst) != NO_GENERATION {
                return;
            }
            if changed {
                self.recovery_continuity.lock().unwrap().clear();
            }
            clear_stale_configuration_error(
                &mut self.controller.lock().unwrap(),
                expected.as_ref(),
                self.lifecycle_sequence.load(Ordering::SeqCst),
                changed,
            )
        };
        if cleared {
            self.publish_state();
        }
    }
}
