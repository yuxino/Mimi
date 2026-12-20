//! Non-secret custom glossary catalog persistence and validation.

use super::persistence::atomic_write;
use super::SettingsStore;
use crate::core::services::glossary::{ActiveTranslationGlossary, GlossaryCatalog};
use std::io::ErrorKind;
use std::path::Path;

pub(super) const GLOSSARY_CATALOG_FILE: &str = "glossaries.json";
const GLOSSARY_UNAVAILABLE: &str = "glossary_storage_unavailable";

pub(super) fn load_glossary_catalog(path: &Path) -> (GlossaryCatalog, bool) {
    match std::fs::read_to_string(path) {
        Ok(text) => match serde_json::from_str::<GlossaryCatalog>(&text)
            .map_err(|_| ())
            .and_then(|catalog| catalog.validated().map_err(|_| ()))
        {
            Ok(catalog) => (catalog, false),
            Err(()) => {
                tracing::warn!("custom glossary catalog unavailable label=invalid_data");
                (GlossaryCatalog::default(), true)
            }
        },
        Err(error) if error.kind() == ErrorKind::NotFound => (GlossaryCatalog::default(), false),
        Err(_) => {
            tracing::warn!("custom glossary catalog unavailable label=read_failed");
            (GlossaryCatalog::default(), true)
        }
    }
}

impl SettingsStore {
    pub fn glossary_catalog(&self) -> Result<GlossaryCatalog, String> {
        if self.glossary_write_blocked {
            return Err(GLOSSARY_UNAVAILABLE.into());
        }
        Ok(self.glossary.lock().unwrap().clone())
    }

    pub fn active_glossary(&self) -> ActiveTranslationGlossary {
        if self.glossary_write_blocked {
            return ActiveTranslationGlossary::default();
        }
        self.glossary.lock().unwrap().resolve_active()
    }

    pub fn save_glossary_catalog(
        &self,
        catalog: GlossaryCatalog,
    ) -> Result<GlossaryCatalog, String> {
        if self.glossary_write_blocked {
            return Err(GLOSSARY_UNAVAILABLE.into());
        }
        let validated = catalog.validated().map_err(|error| error.to_string())?;
        let mut current = self.glossary.lock().unwrap();
        self.write_glossary_catalog(&validated)?;
        *current = validated.clone();
        Ok(validated)
    }

    fn write_glossary_catalog(&self, catalog: &GlossaryCatalog) -> Result<(), String> {
        #[cfg(all(test, feature = "development-debugger", target_os = "macos"))]
        if self.secret.is_read_only() {
            return Err(GLOSSARY_UNAVAILABLE.into());
        }
        if (self.is_ui_test && !self.ui_test_preferences_writable)
            || self.glossary_path.as_os_str().is_empty()
        {
            return Ok(());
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

        // Corrupt file on disk must not be overwritten.
        std::fs::write(dir.join(GLOSSARY_CATALOG_FILE), b"{not valid json").unwrap();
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
        let _ = std::fs::remove_dir_all(dir);
    }
}
