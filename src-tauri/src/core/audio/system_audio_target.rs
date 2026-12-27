//! The system lane can capture the whole system or one explicitly selected app.
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum SystemAudioTarget {
    #[default]
    System,
    Application {
        id: String,
        name: String,
    },
}

impl SystemAudioTarget {
    pub fn application_id(&self) -> Option<&str> {
        match self {
            Self::System => None,
            Self::Application { id, .. } => Some(id),
        }
    }

    pub fn application_name(&self) -> Option<&str> {
        match self {
            Self::System => None,
            Self::Application { name, .. } => Some(name),
        }
    }

    pub fn validate(&self) -> bool {
        match self {
            Self::System => true,
            Self::Application { id, name } => {
                !id.trim().is_empty()
                    && id.len() <= 2048
                    && !name.trim().is_empty()
                    && name.len() <= 256
                    && !id.chars().any(char::is_control)
                    && !name.chars().any(char::is_control)
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn system_is_default_and_application_identity_survives_round_trip() {
        assert_eq!(SystemAudioTarget::default(), SystemAudioTarget::System);
        let app = SystemAudioTarget::Application {
            id: "com.example.player".into(),
            name: "Player".into(),
        };
        let wire = serde_json::to_value(&app).unwrap();
        assert_eq!(wire["kind"], "application");
        assert_eq!(
            serde_json::from_value::<SystemAudioTarget>(wire).unwrap(),
            app
        );
        assert_eq!(app.application_id(), Some("com.example.player"));
        assert!(SystemAudioTarget::System.application_id().is_none());
        assert!(serde_json::from_str::<SystemAudioTarget>(
            r#"{"kind":"application","name":"Player"}"#
        )
        .is_err());
    }

    #[test]
    fn invalid_or_unbounded_targets_are_rejected() {
        for (id, name) in [("", "Player"), ("app", " "), ("app\n", "Player")] {
            assert!(!SystemAudioTarget::Application {
                id: id.into(),
                name: name.into()
            }
            .validate());
        }
        assert!(!SystemAudioTarget::Application {
            id: "x".repeat(2049),
            name: "Player".into()
        }
        .validate());
    }
}

/// AppKit has verified the live owner PIDs for this pass. An installation
/// path can be shared by unrelated instances, so it cannot authorize helpers.
/// External XPC and nested helpers both need an identified, live host.
#[cfg(any(target_os = "macos", test))]
pub fn application_owns_audio_process(
    own_pid: i32,
    pid: i32,
    process_bundle_id: Option<&str>,
    application_id: &str,
    application_pids: &[i32],
    responsible_pid: Option<i32>,
) -> bool {
    if pid <= 0 || pid == own_pid {
        return false;
    }
    if application_pids.contains(&pid) {
        // The retained application itself has independent identity evidence.
        return process_bundle_id.is_none_or(|bundle| bundle == application_id);
    }
    process_bundle_id.is_some_and(|id| !id.trim().is_empty() && id != application_id)
        && responsible_pid
            .is_some_and(|host| host > 0 && host != own_pid && application_pids.contains(&host))
}

#[cfg(test)]
mod process_tests {
    use super::application_owns_audio_process;

    #[test]
    fn only_verified_instances_may_use_the_application_identity() {
        let app = "example.browser";
        let matches = |pid, bundle, host| {
            application_owns_audio_process(99, pid, bundle, app, &[10, 11], host)
        };
        assert!(matches(10, None, None));
        assert!(matches(10, Some(app), None));
        assert!(!matches(10, Some("other.app"), Some(11)));
        assert!(!matches(12, Some(app), Some(10)));
        assert!(!matches(12, Some(app), None));
        assert!(!matches(12, None, Some(10)));
        assert!(!matches(12, Some(" "), Some(10)));
        assert!(!matches(99, Some(app), Some(10)));
        assert!(!matches(0, Some(app), None));
    }

    #[test]
    fn nested_and_external_helpers_require_exact_live_responsibility() {
        let matches = |pid, responsible, apps: &[i32]| {
            application_owns_audio_process(
                99,
                pid,
                Some("helper"),
                "example.browser",
                apps,
                responsible,
            )
        };
        assert!(matches(20, Some(10), &[10]));
        assert!(!matches(10, Some(10), &[10]));
        assert!(!matches(10, Some(11), &[10, 11]));
        assert!(matches(21, Some(11), &[10, 11]));
        assert!(!matches(20, None, &[10]));
        assert!(!matches(20, Some(-1), &[10]));
        assert!(!matches(20, Some(0), &[10]));
        assert!(!matches(20, Some(12), &[10, 11]));
        assert!(!matches(20, Some(10), &[]));
        assert!(!matches(99, Some(10), &[10]));
        assert!(!matches(20, Some(99), &[99]));
        assert!(!matches(0, Some(10), &[10]));
    }
}
