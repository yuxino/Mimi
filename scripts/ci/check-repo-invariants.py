#!/usr/bin/env python3
"""Enforce repository architecture, privacy, UI boundary, and doc invariants.

Replaces unstructured prose rules with fast deterministic checks that run in
local verification and CI. Every check supports `--root` so mutation tests can
verify each failure mode directly.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[2]

RUST_CODE_LEXEMES = re.compile(
    r'r#*"[\s\S]*?"#*|\'(?:\\.|[^\'\\])*\'|"(?:\\.|[^"\\])*"|//[^\n]*|/\*[\s\S]*?\*/'
)
TS_CODE_LEXEMES = re.compile(
    r'`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|//[^\n]*|/\*[\s\S]*?\*/'
)
FENCED_CODE = re.compile(r"```[\s\S]*?```")
MD_LINK = re.compile(r"\[[^\]]+\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
PERSONAL_PATH = re.compile(r"(?:/Users/|/home/|C:\\\\Users\\\\|C:\\Users\\)[A-Za-z0-9._-]+")

ALLOWED_KEYRING_FILES = {
    "src-tauri/src/settings_store/mod.rs",
    "src-tauri/src/settings_store/native_credentials.rs",
    "src-tauri/src/settings_store/file_credentials.rs",
}
ALLOWED_TOAST_REGION_FILES = {
    "src/windows/settings/feedback/SettingsToast.tsx",
    "src/windows/settings/SettingsView.tsx",
    "src/windows/overlay-control/panel/OverlayControlPanel.tsx",
}
FORBIDDEN_WEBSITE_DIRS = ("mimi-web", "website", "web", "site")
FORBIDDEN_PROSE_DIRS = ("docs/plans", "docs/qa")
MAX_AGENTS_MD_BYTES = 4096
DATED_DEV_LOG = re.compile(r"^20\d{2}-\d{2}-\d{2}-.*\.md$")
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp"}
CLIPPY_MANIFESTS = (
    "src-tauri/Cargo.toml",
    "shared/mimi-core/Cargo.toml",
    "shared/mimi-runtime/Cargo.toml",
    "shared/mimi-android-jni/Cargo.toml",
)
SKIP_DIR_NAMES = {".git", "node_modules", "target", "dist", "build", ".gradle", ".cargo-home", ".npm-cache", "vendor"}


def strip_comments(text: str, pattern: re.Pattern[str], hide_strings: bool = False) -> str:
    def replace(match: re.Match[str]) -> str:
        token = match.group()
        if token.startswith(("//", "/*")) or hide_strings:
            return "\n" * token.count("\n") + " "
        return token

    return pattern.sub(replace, text)


def is_test_path(relative: str) -> bool:
    parts = relative.split("/")
    name = parts[-1]
    return (
        "tests" in parts
        or "fixtures" in parts
        or name == "tests.rs"
        or ".test." in name
        or name.endswith(("_test.rs", "-test.py", "-test.sh", ".node.mjs", "TestHarness.tsx"))
        or "TestHarness" in name
    )


def strip_rust_cfg_test(text: str) -> str:
    idx = text.find("#[cfg(test)]")
    return text[:idx] if idx != -1 else text


def walk_files(base: Path) -> list[Path]:
    if not base.is_dir():
        return []
    out: list[Path] = []
    for item in sorted(base.iterdir()):
        if item.name in SKIP_DIR_NAMES:
            continue
        if item.is_dir():
            out.extend(walk_files(item))
        elif item.is_file():
            out.append(item)
    return out


def check(root: Path = ROOT) -> list[str]:
    root = Path(root)
    errors: list[str] = []

    def require(condition: bool, message: str) -> None:
        if not condition:
            errors.append(message)

    def read(relative: str) -> str:
        path = root / relative
        if not path.is_file():
            errors.append(f"missing invariant input: {relative}")
            return ""
        return path.read_text(encoding="utf-8")

    # 1. No `tauri` dependency or imports in portable crates or desktop core/clients.
    for manifest in ("shared/mimi-core/Cargo.toml", "shared/mimi-runtime/Cargo.toml"):
        text = read(manifest)
        require(
            not re.search(r"(?m)^\s*tauri(?:[-_]\w+)?\s*=", text),
            f"portable crate must not depend on tauri: {manifest}",
        )
    for rel_dir in (
        "shared/mimi-core/src",
        "shared/mimi-runtime/src",
        "src-tauri/src/core",
        "src-tauri/src/clients",
    ):
        for path in walk_files(root / rel_dir):
            if path.suffix != ".rs":
                continue
            rel = path.relative_to(root).as_posix()
            code = strip_comments(path.read_text(encoding="utf-8"), RUST_CODE_LEXEMES, hide_strings=True)
            require(
                not re.search(r"\btauri(?:::|\b)", code),
                f"portable module must not reference tauri: {rel}",
            )

    # 2. Legacy native credential store confinement (`keyring` / `native_credentials`).
    for rel_dir in ("src-tauri/src", "shared/mimi-core/src", "shared/mimi-runtime/src"):
        for path in walk_files(root / rel_dir):
            if path.suffix != ".rs":
                continue
            rel = path.relative_to(root).as_posix()
            if rel in ALLOWED_KEYRING_FILES or rel.startswith("src-tauri/src/settings_store/tests/"):
                continue
            code = strip_comments(path.read_text(encoding="utf-8"), RUST_CODE_LEXEMES, hide_strings=True)
            require(
                not re.search(r"\b(keyring|keyring_core|native_credentials|KeyringSecretStore)\b", code),
                f"normal code must not access legacy native credential stores: {rel}",
            )

    # 3. No `.env` or `dotenv` usage in manifests or production source.
    for manifest in (*CLIPPY_MANIFESTS, "package.json"):
        text = read(manifest)
        require(
            not re.search(r'\bdotenvy?\b', text),
            f"manifest must not declare dotenv dependency: {manifest}",
        )
    for rel_dir in ("src-tauri/src", "shared/mimi-core/src", "shared/mimi-runtime/src", "src"):
        for path in walk_files(root / rel_dir):
            if path.suffix not in {".rs", ".ts", ".tsx"}:
                continue
            rel = path.relative_to(root).as_posix()
            if is_test_path(rel):
                continue
            lex = RUST_CODE_LEXEMES if path.suffix == ".rs" else TS_CODE_LEXEMES
            code = strip_comments(path.read_text(encoding="utf-8"), lex, hide_strings=False)
            require(
                not re.search(r'\bdotenvy?\b|["\']\.env["\']', code),
                f"production source must not load .env files: {rel}",
            )

    # 4. No product website copy/subtree in this application repository.
    for dirname in FORBIDDEN_WEBSITE_DIRS:
        require(
            not (root / dirname).exists(),
            f"application repository must not contain website directory: {dirname}/",
        )

    # 5. No committed PR/QA screenshots in internal/agent docs directories.
    for rel_dir in ("docs/development", "docs/plans", "docs/qa"):
        for path in walk_files(root / rel_dir):
            if path.suffix.lower() in IMAGE_EXTENSIONS:
                rel = path.relative_to(root).as_posix()
                errors.append(f"do not commit review/QA screenshots under internal docs: {rel}")

    # 6. Single SettingsToastRegion mount per window in production frontend code.
    for path in walk_files(root / "src"):
        if path.suffix not in {".ts", ".tsx"}:
            continue
        rel = path.relative_to(root).as_posix()
        if is_test_path(rel) or rel in ALLOWED_TOAST_REGION_FILES:
            continue
        code = strip_comments(path.read_text(encoding="utf-8"), TS_CODE_LEXEMES, hide_strings=True)
        require(
            not re.search(r"\bSettingsToastRegion\b", code),
            f"mount SettingsToastRegion only at window root (not in subpage): {rel}",
        )

    # 7. Bilingual release notes: `## English` followed by `## 中文`.
    releases_dir = root / "docs/releases"
    if releases_dir.is_dir():
        for path in sorted(releases_dir.glob("v*.md")):
            rel = path.relative_to(root).as_posix()
            text = path.read_text(encoding="utf-8")
            en_idx = text.find("## English")
            zh_idx = text.find("## 中文")
            require(
                en_idx != -1 and zh_idx != -1 and en_idx < zh_idx,
                f"release notes must contain '## English' followed by '## 中文': {rel}",
            )

    # 8. No leaked personal home paths in non-test source/scripts/docs.
    for rel_dir in ("src", "src-tauri/src", "shared/mimi-core/src", "shared/mimi-runtime/src", "scripts", "docs/development"):
        for path in walk_files(root / rel_dir):
            if path.suffix not in {".rs", ".ts", ".tsx", ".py", ".sh", ".mjs", ".js", ".md"}:
                continue
            rel = path.relative_to(root).as_posix()
            if is_test_path(rel) or rel == "scripts/ci/check-repo-invariants.py":
                continue
            text = path.read_text(encoding="utf-8", errors="ignore")
            if path.suffix == ".rs":
                text = strip_rust_cfg_test(text)
            match = PERSONAL_PATH.search(text)
            if match:
                errors.append(f"personal home path leaked in {rel}: {match.group(0)}")

    # 9. UI language catalog parity between src/lib/i18n.ts and shared/provider-copy.json.
    provider_copy_raw = read("shared/provider-copy.json")
    i18n_raw = read("src/lib/i18n.ts")
    if provider_copy_raw and i18n_raw:
        provider_locales = set(json.loads(provider_copy_raw).get("locales", {}).keys())
        ui_lang_match = re.search(r"export const UI_LANGUAGES\s*=\s*\[([^\]]+)\]", i18n_raw, re.S)
        ui_locales = set(re.findall(r'"([^"]+)"', ui_lang_match.group(1))) if ui_lang_match else set()
        require(
            bool(provider_locales) and provider_locales == ui_locales,
            f"UI_LANGUAGES in src/lib/i18n.ts ({sorted(ui_locales)}) must match shared/provider-copy.json locales ({sorted(provider_locales)})",
        )

    # 10. Clippy await_holding_lock = "deny" in every Rust workspace manifest.
    for manifest in CLIPPY_MANIFESTS:
        text = read(manifest)
        section = re.search(r"(?ms)^\[lints\.clippy\]\s*\n(.*?)(?=^\[|\Z)", text)
        require(
            bool(section and re.search(r'(?m)^await_holding_lock\s*=\s*"deny"\s*$', section.group(1))),
            f"Rust manifest must deny clippy::await_holding_lock: {manifest}",
        )

    # 11. Zero broken relative Markdown links in root, GitHub, user, and development docs.
    md_targets = [
        root / "AGENTS.md",
        root / "docs/README.md",
        root / ".github/CONTRIBUTING.md",
        root / ".github/SECURITY.md",
    ]
    md_targets.extend(sorted(root.glob("README*.md")))
    docs_dir = root / "docs"
    if docs_dir.is_dir():
        md_targets.extend(p for p in sorted(docs_dir.glob("*.md")) if p.name != "README.md")
    android_dir = root / "android"
    if android_dir.is_dir():
        md_targets.extend(sorted(android_dir.glob("README*.md")))
    dev_dir = root / "docs/development"
    if dev_dir.is_dir():
        md_targets.extend(
            p for p in sorted(dev_dir.glob("*.md")) if p.name != "integration-runs.md"
        )
    for md in md_targets:
        if not md.is_file():
            continue
        text = FENCED_CODE.sub("", md.read_text(encoding="utf-8", errors="ignore"))
        rel_md = md.relative_to(root).as_posix()
        for m in MD_LINK.finditer(text):
            raw = m.group(1)
            if raw.startswith(("http://", "https://", "mailto:", "#")):
                continue
            path_part = raw.split("#", 1)[0]
            if not path_part:
                continue
            resolved = (md.parent / path_part).resolve()
            if not resolved.exists():
                errors.append(f"broken relative link in {rel_md}: {raw}")

    # 12. Root AGENTS.md size budget and anti-prose-regrowth guard.
    agents_md = root / "AGENTS.md"
    if agents_md.is_file():
        agents_size = agents_md.stat().st_size
        require(
            agents_size <= MAX_AGENTS_MD_BYTES,
            f"AGENTS.md exceeds {MAX_AGENTS_MD_BYTES}-byte budget ({agents_size} B); enforce rules in code/lints/tests instead of growing prose",
        )
    for rel_dir in FORBIDDEN_PROSE_DIRS:
        require(
            not (root / rel_dir).exists(),
            f"historical prose directory must not be reintroduced (keep history in Git): {rel_dir}/",
        )
    if dev_dir.is_dir():
        require(
            not (dev_dir / "integration-runs.md").exists(),
            "append-only docs/development/integration-runs.md must not be reintroduced",
        )
        for path in sorted(dev_dir.glob("*.md")):
            require(
                not DATED_DEV_LOG.match(path.name),
                f"dated development log must not be committed under docs/development/: {path.name}",
            )

    # 13. Cross-platform release version parity across Desktop and Android manifests.
    pkg_raw = read("package.json")
    tauri_conf_path = root / "src-tauri/tauri.conf.json"
    android_ver_path = root / "android/version.properties"
    if pkg_raw and tauri_conf_path.is_file() and android_ver_path.is_file():
        pkg_version = json.loads(pkg_raw).get("version", "")
        tauri_version = json.loads(tauri_conf_path.read_text(encoding="utf-8")).get("version", "")
        cargo_toml = read("src-tauri/Cargo.toml")
        cargo_match = re.search(r'(?m)^version\s*=\s*"([^"]+)"', cargo_toml)
        cargo_version = cargo_match.group(1) if cargo_match else ""
        android_props = android_ver_path.read_text(encoding="utf-8")
        android_name_match = re.search(r"(?m)^versionName=(.+)$", android_props)
        android_code_match = re.search(r"(?m)^versionCode=(\d+)$", android_props)
        android_version = android_name_match.group(1).strip() if android_name_match else ""
        android_code = int(android_code_match.group(1)) if android_code_match else -1
        pkg_lock_path = root / "package-lock.json"
        lock_versions: dict[str, str] = {}
        if pkg_lock_path.is_file():
            pkg_lock = json.loads(pkg_lock_path.read_text(encoding="utf-8"))
            lock_versions["package-lock.json"] = pkg_lock.get("version", "")
            lock_versions['package-lock.json[""]'] = pkg_lock.get("packages", {}).get("", {}).get("version", "")
        version_map = {
            "package.json": pkg_version,
            "src-tauri/tauri.conf.json": tauri_version,
            "src-tauri/Cargo.toml": cargo_version,
            "android/version.properties": android_version,
            **lock_versions,
        }
        require(
            bool(pkg_version) and len(set(version_map.values())) == 1,
            f"release version mismatch across manifests: {version_map}",
        )
        semver_match = re.fullmatch(r"(\d+)\.(\d+)\.(\d+)", pkg_version)
        if semver_match:
            expected_code = int(semver_match.group(1)) * 10000 + int(semver_match.group(2)) * 100 + int(semver_match.group(3))
            require(
                android_code == expected_code,
                f"android/version.properties versionCode ({android_code}) must equal {expected_code} for {pkg_version}",
            )

    # 14. Cross-platform default speech model parity (shared Rust <-> Desktop TS <-> Android Kotlin).
    ts_caps_path = root / "src/lib/providers/providerCapabilities.ts"
    kt_catalog_path = root / "android/app/src/main/java/app/yuxino/mimi/android/provider/ServiceCatalog.kt"
    rust_provider_path = root / "shared/mimi-runtime/src/core/services/provider.rs"
    if ts_caps_path.is_file() and kt_catalog_path.is_file() and rust_provider_path.is_file():
        def rust_const(rel_path: str, pattern: str) -> str:
            match = re.search(pattern, read(rel_path))
            return match.group(1) if match else ""

        rust_defaults = {
            "translation": {
                "googleGeminiLive": rust_const(
                    "shared/mimi-runtime/src/core/protocols/realtime/gemini_live.rs",
                    r'pub const MODEL:\s*&\'static str\s*=\s*"([^"]+)"',
                ),
                "openAIRealtime": rust_const(
                    "shared/mimi-runtime/src/core/protocols/realtime/openai_realtime.rs",
                    r'pub const MODEL:\s*&\'static str\s*=\s*"([^"]+)"',
                ),
                "openRouterRealtime": rust_const(
                    "shared/mimi-runtime/src/core/protocols/realtime/openai_realtime.rs",
                    r'pub const OPENROUTER_MODEL:\s*&\'static str\s*=\s*"([^"]+)"',
                ),
                "alibabaCloud": rust_const(
                    "shared/mimi-runtime/src/core/services/provider.rs",
                    r'Self::LiveTranslate\s*=>\s*Some\("([^"]+)"\)',
                ),
                "xAIRealtime": rust_const(
                    "shared/mimi-runtime/src/core/protocols/realtime/xai_realtime.rs",
                    r'pub const MODEL:\s*&\'static str\s*=\s*"([^"]+)"',
                ),
                "tencentCloud": rust_const(
                    "shared/mimi-runtime/src/core/protocols/realtime/tencent_cloud.rs",
                    r'pub const TRANSLATION_MODEL:\s*&\'static str\s*=\s*"([^"]+)"',
                ),
            },
            "recognition": {
                "googleGeminiLive": rust_const(
                    "shared/mimi-runtime/src/core/protocols/recognition/gemini_transcribe.rs",
                    r'pub const MODEL:\s*&str\s*=\s*"([^"]+)"',
                ),
                "openAIRealtime": rust_const(
                    "shared/mimi-runtime/src/core/services/provider.rs",
                    r'pub const DEFAULT_OPENAI_ASR_MODEL:\s*&str\s*=\s*"([^"]+)"',
                ),
                "alibabaCloud": rust_const(
                    "shared/mimi-runtime/src/core/protocols/recognition/audio3.rs",
                    r'pub const MODEL:\s*&\'static str\s*=\s*"([^"]+)"',
                ),
                "xAIRealtime": rust_const(
                    "shared/mimi-runtime/src/core/protocols/recognition/xai_stt.rs",
                    r'pub const MODEL:\s*&str\s*=\s*"([^"]+)"',
                ),
                "openRouterRealtimeAsr": rust_const(
                    "shared/mimi-runtime/src/core/protocols/recognition/elevenlabs_scribe.rs",
                    r'pub const MODEL:\s*&str\s*=\s*"([^"]+)"',
                ),
            },
            "sourceTranscription": {
                "openAIRealtime": rust_const(
                    "shared/mimi-runtime/src/core/protocols/realtime/openai_realtime.rs",
                    r'pub const SOURCE_TRANSCRIPTION_MODEL:\s*&\'static str\s*=\s*"([^"]+)"',
                ),
                "xAIRealtime": rust_const(
                    "shared/mimi-runtime/src/core/protocols/realtime/xai_realtime.rs",
                    r'pub const TRANSCRIPTION_MODEL:\s*&\'static str\s*=\s*"([^"]+)"',
                ),
            },
        }
        ts_text = ts_caps_path.read_text(encoding="utf-8")
        kt_text = kt_catalog_path.read_text(encoding="utf-8")

        def parse_ts_map(const_name: str) -> dict[str, str]:
            match = re.search(rf"export const {const_name}[^=]*=\s*\{{([^}}]+)\}}", ts_text, re.S)
            if not match:
                return {}
            return dict(re.findall(r'([A-Za-z0-9_]+)\s*:\s*"([^"]+)"', match.group(1)))

        def parse_kt_when(prop_name: str) -> dict[str, str]:
            match = re.search(rf"val {prop_name}:[^{{]+\{{([^}}]+)\}}", kt_text, re.S)
            if not match:
                return {}
            kt_to_wire = {
                "GEMINI": "googleGeminiLive",
                "OPENAI": "openAIRealtime",
                "OPENROUTER_REALTIME": "openRouterRealtime",
                "OPENROUTER_REALTIME_ASR": "openRouterRealtimeAsr",
                "DASHSCOPE": "alibabaCloud",
                "XAI": "xAIRealtime",
                "TENCENT": "tencentCloud",
            }
            parsed: dict[str, str] = {}
            for key, value in re.findall(r'([A-Z_]+)\s*->\s*"([^"]+)"', match.group(1)):
                if key in kt_to_wire:
                    parsed[kt_to_wire[key]] = value
            return parsed

        ts_maps = {
            "translation": parse_ts_map("DEFAULT_SPEECH_TRANSLATION_MODELS"),
            "recognition": {k: v for k, v in parse_ts_map("DEFAULT_SPEECH_RECOGNITION_MODELS").items() if k != "deepLX"},
            "sourceTranscription": parse_ts_map("DEFAULT_SPEECH_SOURCE_TRANSCRIPTION_MODELS"),
        }
        kt_maps = {
            "translation": parse_kt_when("defaultTranslationModel"),
            "recognition": parse_kt_when("defaultRecognitionModel"),
            "sourceTranscription": parse_kt_when("defaultSourceTranscriptionModel"),
        }
        for slot, expected in rust_defaults.items():
            require(
                all(expected.values()),
                f"failed to extract shared Rust default speech models for slot {slot}: {expected}",
            )
            require(
                ts_maps[slot] == expected,
                f"Desktop TS default speech models ({slot}) drifted from shared Rust: ts={ts_maps[slot]} rust={expected}",
            )
            require(
                kt_maps[slot] == expected,
                f"Android Kotlin default speech models ({slot}) drifted from shared Rust: kt={kt_maps[slot]} rust={expected}",
            )

    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    args = parser.parse_args()
    errors = check(args.root)
    if errors:
        for error in errors:
            print(f"repo invariant: {error}", file=sys.stderr)
        return 1
    print("Repository invariants verified (layering, credentials, UI bounds, locales, lints, links).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
