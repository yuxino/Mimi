//! Custom glossary IPC commands, native JSON export, and live session hot-updates.

use super::AppState;
use crate::core::services::glossary::GlossaryCatalog;
use serde::Serialize;
use tauri::{AppHandle, Emitter, State};
use tauri_plugin_dialog::DialogExt;

#[tauri::command]
pub async fn glossary_get(
    window: tauri::WebviewWindow,
    state: State<'_, AppState>,
) -> Result<GlossaryCatalog, String> {
    if window.label() != "settings" {
        return Err("glossary_access_denied".into());
    }
    let _commit = state.glossary_commit.lock().unwrap();
    let catalog = state.settings.glossary_catalog()?;
    // Retry may have recovered a catalog that was unavailable at startup.
    state.session.update_glossary(catalog.resolve_active());
    Ok(catalog)
}

#[tauri::command]
pub async fn glossary_save(
    app: AppHandle,
    window: tauri::WebviewWindow,
    state: State<'_, AppState>,
    catalog: GlossaryCatalog,
) -> Result<GlossaryCatalog, String> {
    if window.label() != "settings" {
        return Err("Custom glossaries can only be edited in settings.".into());
    }
    // Serialize disk commit, hot update and notification as one operation.
    let _commit = state.glossary_commit.lock().unwrap();
    let saved = state.settings.save_glossary_catalog(catalog)?;
    let active = saved.resolve_active();
    state.session.update_glossary(active);
    let _ = app.emit_to("settings", "glossary-changed", &saved);
    Ok(saved)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ExportGlossaryEntry<'a> {
    source: &'a str,
    target: &'a str,
    #[serde(skip_serializing_if = "is_true")]
    enabled: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ExportGlossarySet<'a> {
    name: &'a str,
    #[serde(skip_serializing_if = "is_true")]
    enabled: bool,
    #[serde(skip_serializing_if = "str::is_empty")]
    context: &'a str,
    entries: Vec<ExportGlossaryEntry<'a>>,
}

fn is_true(value: &bool) -> bool {
    *value
}

fn sanitize_export_filename(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .map(|ch| match ch {
            '\\' | '/' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '-',
            ch if ch.is_control() => '-',
            other => other,
        })
        .collect();
    let trimmed = cleaned.trim().trim_matches('.');
    let base = if trimmed.is_empty() {
        "mimi-glossary"
    } else {
        trimmed
    };
    // Keep the suggested component within the common 255-byte filesystem limit.
    let mut end = base.len().min(250);
    while !base.is_char_boundary(end) {
        end -= 1;
    }
    format!("{}.json", &base[..end])
}

#[tauri::command]
pub async fn glossary_export_set(
    app: AppHandle,
    window: tauri::WebviewWindow,
    state: State<'_, AppState>,
    set_id: String,
) -> Result<bool, String> {
    if window.label() != "settings" {
        return Err("Custom glossaries can only be exported from settings.".into());
    }
    let catalog = state.settings.glossary_catalog()?;
    let set = catalog
        .sets
        .iter()
        .find(|item| item.id == set_id)
        .ok_or_else(|| "glossary_set_not_found".to_string())?;
    let export = ExportGlossarySet {
        name: &set.name,
        enabled: set.enabled,
        context: set.context.trim(),
        entries: set
            .entries
            .iter()
            .map(|entry| ExportGlossaryEntry {
                source: &entry.source,
                target: &entry.target,
                enabled: entry.enabled,
            })
            .collect(),
    };
    let bytes = serde_json::to_vec_pretty(&export)
        .map_err(|_| "The glossary export could not be encoded.".to_string())?;
    let file_name = sanitize_export_filename(&set.name);

    let (tx, rx) = tokio::sync::oneshot::channel();
    app.dialog()
        .file()
        .add_filter("JSON", &["json"])
        .set_file_name(file_name)
        .save_file(move |path| {
            let _ = tx.send(path);
        });
    let Some(path) = rx
        .await
        .map_err(|_| "The export dialog closed unexpectedly.".to_string())?
    else {
        return Ok(false);
    };
    let path = path
        .into_path()
        .map_err(|_| "The export destination is not a local file.".to_string())?;
    tokio::task::spawn_blocking(move || crate::settings_store::atomic_write(&path, &bytes))
        .await
        .map_err(|_| "The glossary export could not be completed.".to_string())?
        .map_err(|_| "The glossary export could not be saved.".to_string())?;
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn export_filename_is_a_single_bounded_utf8_component() {
        let name = sanitize_export_filename(&format!("../{}", "😀".repeat(80)));
        assert!(name.len() <= 255 && name.ends_with(".json"));
        assert!(!name.contains('/'));
        assert_eq!(sanitize_export_filename("..."), "mimi-glossary.json");
    }
}
