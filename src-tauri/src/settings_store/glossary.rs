//! Non-secret custom glossary catalog persistence and validation.

use super::persistence::atomic_write;
use super::SettingsStore;
use crate::core::services::glossary::{ActiveTranslationGlossary, GlossaryCatalog};
use std::io::{ErrorKind, Read};
use std::path::Path;

pub(super) const GLOSSARY_CATALOG_FILE: &str = "glossaries.json";
const GLOSSARY_UNAVAILABLE: &str = "glossary_storage_unavailable";

// The largest valid Mimi-generated catalog fits in under 6 MiB, including
// UTF-8 expansion, JSON escaping and pretty-printing.
const MAX_CATALOG_BYTES: u64 = 8 * 1024 * 1024;

pub(super) fn load_glossary_catalog(path: &Path) -> Option<GlossaryCatalog> {
    let file = match std::fs::File::open(path) {
        Ok(file) => file,
        Err(error) if error.kind() == ErrorKind::NotFound => {
            return Some(GlossaryCatalog::default())
        }
        Err(_) => {
            tracing::warn!("custom glossary catalog unavailable label=read_failed");
            return None;
        }
    };
    let mut bytes = Vec::new();
    if file
        .take(MAX_CATALOG_BYTES + 1)
        .read_to_end(&mut bytes)
        .is_err()
        || bytes.len() as u64 > MAX_CATALOG_BYTES
    {
        tracing::warn!("custom glossary catalog unavailable label=read_failed");
        return None;
    }
    let catalog = serde_json::from_slice::<GlossaryCatalog>(&bytes)
        .ok()
        .and_then(|catalog| catalog.validated().ok());
    if catalog.is_none() {
        tracing::warn!("custom glossary catalog unavailable label=invalid_data");
    }
    catalog
}

impl SettingsStore {
    pub fn glossary_catalog(&self) -> Result<GlossaryCatalog, String> {
        let mut current = self.glossary.lock().unwrap();
        if current.is_none() {
            *current = load_glossary_catalog(&self.glossary_path);
        }
        current
            .clone()
            .ok_or_else(|| GLOSSARY_UNAVAILABLE.to_string())
    }

    pub fn active_glossary(&self) -> ActiveTranslationGlossary {
        self.glossary
            .lock()
            .unwrap()
            .as_ref()
            .map(GlossaryCatalog::resolve_active)
            .unwrap_or_default()
    }

    pub fn save_glossary_catalog(
        &self,
        catalog: GlossaryCatalog,
    ) -> Result<GlossaryCatalog, String> {
        let validated = catalog.validated().map_err(|error| error.to_string())?;
        let mut current = self.glossary.lock().unwrap();
        let previous = current
            .as_ref()
            .ok_or_else(|| GLOSSARY_UNAVAILABLE.to_string())?;
        self.write_glossary_catalog(previous, &validated)?;
        *current = Some(validated.clone());
        Ok(validated)
    }

    fn write_glossary_catalog(
        &self,
        previous: &GlossaryCatalog,
        catalog: &GlossaryCatalog,
    ) -> Result<(), String> {
        #[cfg(all(test, feature = "development-debugger", target_os = "macos"))]
        if self.secret.is_read_only() {
            return Err(GLOSSARY_UNAVAILABLE.into());
        }
        if (self.is_ui_test && !self.ui_test_preferences_writable)
            || self.glossary_path.as_os_str().is_empty()
        {
            return Ok(());
        }
        // Do not overwrite corruption or external changes after startup.
        if load_glossary_catalog(&self.glossary_path).as_ref() != Some(previous) {
            return Err(GLOSSARY_UNAVAILABLE.into());
        }
        let bytes =
            serde_json::to_vec_pretty(catalog).map_err(|_| GLOSSARY_UNAVAILABLE.to_string())?;
        atomic_write(&self.glossary_path, &bytes).map_err(|_| GLOSSARY_UNAVAILABLE.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::services::glossary::{GlossaryEntry, GlossarySet};
    use crate::settings_store::SecretStore;
    use std::collections::HashMap;
    use std::sync::Mutex;

    struct MemorySecrets(Mutex<HashMap<(String, String), String>>);
    impl SecretStore for MemorySecrets {
        fn load(
            &self,
            s: &str,
            a: &str,
        ) -> Result<Option<String>, crate::settings_store::SecretStoreError> {
            Ok(self.0.lock().unwrap().get(&(s.into(), a.into())).cloned())
        }
        fn save(
            &self,
            s: &str,
            a: &str,
            v: &str,
        ) -> Result<(), crate::settings_store::SecretStoreError> {
            self.0
                .lock()
                .unwrap()
                .insert((s.into(), a.into()), v.into());
            Ok(())
        }
        fn delete(&self, s: &str, a: &str) -> Result<(), crate::settings_store::SecretStoreError> {
            self.0.lock().unwrap().remove(&(s.into(), a.into()));
            Ok(())
        }
    }

    #[test]
    fn persists_and_reloads_glossary_catalog_and_protects_corrupt_files() {
        let dir = std::env::temp_dir().join(format!("mimi-glossary-test-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&dir).unwrap();
        let store =
            SettingsStore::at_path(dir.clone(), Box::new(MemorySecrets(Default::default())));
        let saved = store
            .save_glossary_catalog(GlossaryCatalog {
                schema_version: 1,
                enabled: true,
                include_recent_context: true,
                sets: vec![GlossarySet {
                    id: "stream".into(),
                    name: "JP Stream".into(),
                    enabled: true,
                    context: "Casual Japanese stream".into(),
                    entries: vec![GlossaryEntry {
                        id: "e1".into(),
                        source: "みこ".into(),
                        target: "樱巫女".into(),
                        enabled: true,
                    }],
                }],
            })
            .unwrap();
        assert_eq!(saved.sets.len(), 1);
        assert_eq!(store.active_glossary().terms.len(), 1);

        let reloaded =
            SettingsStore::at_path(dir.clone(), Box::new(MemorySecrets(Default::default())));
        assert_eq!(reloaded.glossary_catalog().unwrap(), saved);

        // Verify active glossary flows into the session configuration builder.
        let profile = reloaded.active_profile().unwrap();
        reloaded
            .save_api_key_for_profile(&profile, "synthetic-alibaba-key", true)
            .unwrap();
        let config = reloaded.configuration_for_profile(&profile).unwrap();
        assert_eq!(config.glossary.terms.len(), 1);
        assert_eq!(config.glossary.terms[0].source, "みこ");
        assert_eq!(config.glossary.terms[0].target, "樱巫女");
        assert_eq!(config.glossary.context, "Casual Japanese stream");

        // A valid JSON export, a truncated catalog or a future schema must
        // never be mistaken for an empty catalog and overwritten.
        for invalid in [
            r#"{}"#,
            r#"{"name":"export","entries":[]}"#,
            r#"{"schemaVersion":0,"enabled":true,"includeRecentContext":true,"sets":[]}"#,
            r#"{"schemaVersion":1,"enabled":true,"includeRecentContext":true,"sets":[{"id":"s","name":"partial"}]}"#,
        ] {
            std::fs::write(dir.join(GLOSSARY_CATALOG_FILE), invalid).unwrap();
            assert!(load_glossary_catalog(&dir.join(GLOSSARY_CATALOG_FILE)).is_none());
        }
        // Corrupt file on disk must not be overwritten.
        std::fs::write(dir.join(GLOSSARY_CATALOG_FILE), b"{not valid json").unwrap();
        assert!(reloaded
            .save_glossary_catalog(GlossaryCatalog::default())
            .is_err());
        assert_eq!(reloaded.glossary_catalog().unwrap(), saved);
        let blocked =
            SettingsStore::at_path(dir.clone(), Box::new(MemorySecrets(Default::default())));
        assert!(blocked.glossary_catalog().is_err());
        assert!(blocked
            .save_glossary_catalog(GlossaryCatalog::default())
            .is_err());
        assert_eq!(
            std::fs::read_to_string(dir.join(GLOSSARY_CATALOG_FILE)).unwrap(),
            "{not valid json"
        );
        std::fs::write(
            dir.join(GLOSSARY_CATALOG_FILE),
            serde_json::to_vec(&saved).unwrap(),
        )
        .unwrap();
        assert_eq!(blocked.glossary_catalog().unwrap(), saved);
        blocked
            .save_glossary_catalog(GlossaryCatalog::default())
            .unwrap();
        let _ = std::fs::remove_dir_all(dir);
    }
}
