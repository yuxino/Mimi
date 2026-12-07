#!/usr/bin/env python3
"""Rejection/mutation tests for scripts/ci/check-repo-invariants.py."""
from __future__ import annotations

import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

SCRIPT = Path(__file__).with_name("check-repo-invariants.py")
spec = importlib.util.spec_from_file_location("repo_invariants", SCRIPT)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def build_minimal_valid_repo(root: Path) -> None:
    files = {
        "package.json": json.dumps({"name": "mimi", "dependencies": {"react": "^19.0.0"}}),
        "AGENTS.md": "# AGENTS\nSee [docs](docs/README.md).\n",
        "docs/README.md": "# Docs\n",
        ".github/CONTRIBUTING.md": "# Contributing\n",
        ".github/SECURITY.md": "# Security\n",
        "docs/releases/v1.0.0.md": "## English\n\nFix.\n\n## 中文\n\n修复。\n",
        "shared/provider-copy.json": json.dumps({"locales": {"en": "values", "zh": "values-zh"}}),
        "src/lib/i18n.ts": 'export const UI_LANGUAGES = ["en", "zh"] as const;\n',
        "src/windows/settings/feedback/SettingsToast.tsx": "export function SettingsToastRegion() { return null; }\n",
        "src/windows/settings/SettingsView.tsx": "export const V = SettingsToastRegion;\n",
        "src/windows/overlay-control/panel/OverlayControlPanel.tsx": "export const P = SettingsToastRegion;\n",
        "src-tauri/src/settings_store/mod.rs": "mod native_credentials;\n",
        "src-tauri/src/settings_store/native_credentials.rs": "pub fn legacy() { let _ = keyring::Entry::new(\"a\", \"b\"); }\n",
        "src-tauri/src/core/mod.rs": "pub fn ok() {}\n",
        "src-tauri/src/clients/mod.rs": "pub fn ok() {}\n",
        "shared/mimi-core/src/lib.rs": "pub fn core_ok() {}\n",
        "shared/mimi-runtime/src/lib.rs": "pub fn runtime_ok() {}\n",
    }
    for manifest in module.CLIPPY_MANIFESTS:
        files[manifest] = '[package]\nname = "x"\n\n[lints.clippy]\nawait_holding_lock = "deny"\n'
    for rel, content in files.items():
        path = root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")


class RepoInvariantsTests(unittest.TestCase):
    def run_mutation(self, mutate, expected_substring: str) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            build_minimal_valid_repo(root)
            self.assertEqual(module.check(root), [])
            mutate(root)
            errors = module.check(root)
            self.assertTrue(
                any(expected_substring in err for err in errors),
                f"expected error containing {expected_substring!r}, got {errors!r}",
            )

    def test_real_repository_passes(self) -> None:
        self.assertEqual(module.check(module.ROOT), [])

    def test_rejects_tauri_import_in_core(self) -> None:
        def mutate(root: Path) -> None:
            (root / "src-tauri/src/core/leak.rs").write_text("use tauri::Manager;\n", encoding="utf-8")

        self.run_mutation(mutate, "portable module must not reference tauri")

    def test_rejects_tauri_dep_in_shared_crate(self) -> None:
        def mutate(root: Path) -> None:
            p = root / "shared/mimi-runtime/Cargo.toml"
            p.write_text(p.read_text() + '\n[dependencies]\ntauri = "2"\n', encoding="utf-8")

        self.run_mutation(mutate, "portable crate must not depend on tauri")

    def test_rejects_keyring_outside_legacy_boundary(self) -> None:
        def mutate(root: Path) -> None:
            p = root / "src-tauri/src/commands/settings.rs"
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text("pub fn bad() { let _ = keyring::Entry::new(\"s\", \"a\"); }\n", encoding="utf-8")

        self.run_mutation(mutate, "legacy native credential stores")

    def test_rejects_dotenv_dependency_and_env_load(self) -> None:
        def mutate_dep(root: Path) -> None:
            p = root / "src-tauri/Cargo.toml"
            p.write_text(p.read_text() + '\n[dependencies]\ndotenvy = "0.15"\n', encoding="utf-8")

        self.run_mutation(mutate_dep, "dotenv dependency")

        def mutate_src(root: Path) -> None:
            (root / "src-tauri/src/main.rs").write_text('fn load() { let _ = std::fs::read(".env"); }\n', encoding="utf-8")

        self.run_mutation(mutate_src, "must not load .env")

    def test_rejects_website_subtree(self) -> None:
        def mutate(root: Path) -> None:
            (root / "website").mkdir()

        self.run_mutation(mutate, "website directory")

    def test_rejects_committed_screenshot_in_internal_docs(self) -> None:
        def mutate(root: Path) -> None:
            p = root / "docs/development/review.png"
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(b"\x89PNG")

        self.run_mutation(mutate, "review/QA screenshots")

    def test_rejects_duplicate_toast_region_mount(self) -> None:
        def mutate(root: Path) -> None:
            p = root / "src/windows/settings/audio/AudioPage.tsx"
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text("export const A = () => <SettingsToastRegion />;\n", encoding="utf-8")

        self.run_mutation(mutate, "SettingsToastRegion only at window root")

    def test_rejects_missing_or_reordered_bilingual_release_notes(self) -> None:
        def mutate(root: Path) -> None:
            (root / "docs/releases/v2.0.0.md").write_text("## 中文\n\n先中文。\n\n## English\n\nThen EN.\n", encoding="utf-8")

        self.run_mutation(mutate, "release notes must contain")

    def test_rejects_personal_home_path(self) -> None:
        def mutate(root: Path) -> None:
            (root / "src/lib/leak.ts").write_text('export const p = "/Users/alice/dev";\n', encoding="utf-8")

        self.run_mutation(mutate, "personal home path leaked")

    def test_rejects_ui_language_drift(self) -> None:
        def mutate(root: Path) -> None:
            (root / "src/lib/i18n.ts").write_text('export const UI_LANGUAGES = ["en"] as const;\n', encoding="utf-8")

        self.run_mutation(mutate, "UI_LANGUAGES in src/lib/i18n.ts")

    def test_rejects_missing_clippy_await_holding_lock_deny(self) -> None:
        def mutate(root: Path) -> None:
            (root / "shared/mimi-runtime/Cargo.toml").write_text('[package]\nname = "mimi-runtime"\n', encoding="utf-8")

        self.run_mutation(mutate, "deny clippy::await_holding_lock")

    def test_rejects_broken_markdown_link(self) -> None:
        def mutate(root: Path) -> None:
            (root / "AGENTS.md").write_text("See [missing](docs/development/does-not-exist.md).\n", encoding="utf-8")

        self.run_mutation(mutate, "broken relative link")

    def test_rejects_oversized_agents_md(self) -> None:
        def mutate(root: Path) -> None:
            (root / "AGENTS.md").write_text("# AGENTS\n" + ("x" * (module.MAX_AGENTS_MD_BYTES + 1)), encoding="utf-8")

        self.run_mutation(mutate, "exceeds")

    def test_rejects_reintroduced_prose_piles(self) -> None:
        def mutate_plans(root: Path) -> None:
            p = root / "docs/plans/2026-12-07-new-plan.md"
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text("# Plan\n", encoding="utf-8")

        self.run_mutation(mutate_plans, "historical prose directory")

        def mutate_dated_log(root: Path) -> None:
            p = root / "docs/development/2026-12-07-status.md"
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text("# Log\n", encoding="utf-8")

        self.run_mutation(mutate_dated_log, "dated development log")


if __name__ == "__main__":
    unittest.main()
