#!/usr/bin/env bash
set -euo pipefail

# Canonical automated check for the mimi Tauri application:
# Rust formatting + clippy (warnings as errors) + the full unit-test suite,
# then the frontend lint/test pipeline and typechecked production build, then a
# whitespace/error check on the diff.
# Independent lanes (scripts, shared Rust, desktop Rust, frontend) run in
# parallel using isolated target/cache directories to minimize wall-clock time.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_DIR"

# Local tool caches (the home caches on CI machines can be root-owned).
export CARGO_HOME="${CARGO_HOME:-$PROJECT_DIR/.cargo-home}"
export npm_config_cache="${npm_config_cache:-$PROJECT_DIR/.npm-cache}"

# Bound per-lane concurrency when all four lanes run in parallel so cold Rust
# builds do not starve Vitest workers past their 5s per-test timeout.
detect_cpu_count() {
  sysctl -n hw.ncpu 2>/dev/null || nproc 2>/dev/null || echo 4
}
CPU_COUNT="$(detect_cpu_count)"
LANE_CARGO_JOBS="${CARGO_BUILD_JOBS:-$(( CPU_COUNT > 2 ? (CPU_COUNT + 1) / 2 : 1 ))}"
LANE_VITEST_WORKERS="${MIMI_VITEST_WORKERS:-$(( CPU_COUNT > 4 ? (CPU_COUNT + 1) / 2 : CPU_COUNT ))}"

FORCE_ALL_SCRIPTS="${MIMI_CHECK_ALL_SCRIPTS:-0}"
if [[ $# -gt 0 ]]; then
  if [[ "$1" == "--quick" ]]; then
    shift
    exec bash "$SCRIPT_DIR/development/check-quick.sh" "$@"
  elif [[ "$1" == "--all" && $# -eq 1 ]]; then
    FORCE_ALL_SCRIPTS=1
  else
    echo "Usage: ./scripts/check.sh [--all | --quick frontend [src/files...] | --quick desktop [test-filter] | --quick shared]" >&2
    exit 2
  fi
fi

should_run_script_self_tests() {
  if [[ "$FORCE_ALL_SCRIPTS" == "1" || "${CI:-}" == "true" ]]; then
    return 0
  fi
  if ! command -v git >/dev/null 2>&1 || ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    return 0
  fi
  local changed
  changed="$(
    {
      git diff --name-only HEAD 2>/dev/null || true
      git ls-files --others --exclude-standard 2>/dev/null || true
    } | grep -E '^(scripts/|\.github/)' || true
  )"
  [[ -n "$changed" ]]
}

LOG_DIR="$(mktemp -d)"
trap 'rm -rf "$LOG_DIR"' EXIT

run_lane() {
  local name="$1"
  local log="$2"
  shift 2
  {
    echo "==> [$name] start"
    "$@"
    echo "==> [$name] ok"
  } >"$log" 2>&1
}

run_scripts_lane() {
  local sub_pids=()
  local sub_names=()
  local sub_logs=()
  local idx=0

  spawn_sub() {
    local sname="$1"
    shift
    local slog="$LOG_DIR/script-$idx.log"
    idx=$((idx + 1))
    sub_names+=("$sname")
    sub_logs+=("$slog")
    ("$@") >"$slog" 2>&1 &
    sub_pids+=($!)
  }

  spawn_sub "fast script tests" bash -euo pipefail -c '
    bash scripts/development/check-quick-test.sh
    bash scripts/development/dev-app-launch-test.sh
    node --test scripts/development/dev-app-watch.node.mjs
    python3 scripts/linux/check-appimage-permissions-test.py
    python3 -B scripts/linux/check-appimage-gles-test.py
    python3 -B scripts/linux/check-linux-input-region-trace-test.py
    python3 -B scripts/diagnostics/analyze-development-case-test.py
    python3 -B scripts/diagnostics/analyze-translation-comparison-test.py
    python3 -B scripts/development/run-development-batch-test.py
    python3 -B scripts/ci/ci-scope-test.py
    python3 -B scripts/ci/check-repo-invariants.py
    python3 -B scripts/ci/check-repo-invariants-test.py
    node --test scripts/updates/updater-manifest.node.mjs
  '
  spawn_sub "linux-keyring-first-save-driver-test" python3 -B "$SCRIPT_DIR/linux/linux-keyring-first-save-driver-test.py"
  spawn_sub "prepare-macos-release-test" python3 -B "$SCRIPT_DIR/macos/prepare-macos-release-test.py"
  spawn_sub "check-apple-translation" bash "$SCRIPT_DIR/macos/check-apple-translation.sh"
  if [[ "$(uname -s)" == "Darwin" ]]; then
    spawn_sub "macos signing and recovery" bash -euo pipefail -c '
      ./scripts/development/dev-app-recovery-test.sh
      ./scripts/macos/macos-signing-test.sh
      python3 scripts/macos/extract-macos-updater-test.py
    '
  fi

  local failed=0
  for i in "${!sub_pids[@]}"; do
    if ! wait "${sub_pids[$i]}"; then
      echo "FAILED script group: ${sub_names[$i]}" >&2
      cat "${sub_logs[$i]}" >&2
      failed=1
    fi
  done
  return "$failed"
}

run_desktop_rust_lane() {
  echo "==> cargo fmt --check"
  cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
  echo "==> cargo clippy -D warnings"
  cargo clippy --locked --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
  echo "==> cargo test"
  cargo test --locked --manifest-path src-tauri/Cargo.toml
  # Windows compile-level verification when explicitly requested (the MSVC
  # target's C dependencies cannot cross-compile from macOS without an external
  # Windows SDK; CI runs the full Rust suite on native x64 and ARM64 Windows).
  if [[ "${MIMI_CHECK_WINDOWS:-0}" == "1" ]]; then
    echo "==> cargo check (windows-msvc)"
    cargo check --locked --manifest-path src-tauri/Cargo.toml --target x86_64-pc-windows-msvc
  else
    echo "==> skipping windows-msvc check (set MIMI_CHECK_WINDOWS=1 to enable)"
  fi
}

run_frontend_lane() {
  source "$SCRIPT_DIR/development/frontend-tools.sh"
  local lint_log="$LOG_DIR/fe-lint.log"
  local test_log="$LOG_DIR/fe-test.log"
  local build_log="$LOG_DIR/fe-build.log"
  (mimi_frontend_run lint) >"$lint_log" 2>&1 &
  local lint_pid=$!
  (mimi_frontend_run test --maxWorkers="$LANE_VITEST_WORKERS") >"$test_log" 2>&1 &
  local test_pid=$!
  (
    mimi_frontend_run build
    node --test scripts/frontend/check-production-debugger.node.mjs
  ) >"$build_log" 2>&1 &
  local build_pid=$!

  local failed=0
  if ! wait "$lint_pid"; then echo "FAILED: frontend lint" >&2; cat "$lint_log" >&2; failed=1; fi
  if ! wait "$test_pid"; then echo "FAILED: frontend tests" >&2; cat "$test_log" >&2; failed=1; fi
  if ! wait "$build_pid"; then echo "FAILED: frontend build" >&2; cat "$build_log" >&2; failed=1; fi
  return "$failed"
}

lane_names=()
lane_logs=()
lane_pids=()

if should_run_script_self_tests; then
  lane_names+=("scripts")
  lane_logs+=("$LOG_DIR/lane-scripts.log")
  run_lane "scripts" "$LOG_DIR/lane-scripts.log" run_scripts_lane &
  lane_pids+=($!)
else
  # Still verify Apple Translation weak-linking / native Swift safety locally on macOS.
  lane_names+=("apple-translation")
  lane_logs+=("$LOG_DIR/lane-apple.log")
  run_lane "apple-translation" "$LOG_DIR/lane-apple.log" bash "$SCRIPT_DIR/macos/check-apple-translation.sh" &
  lane_pids+=($!)
  echo "==> skipping script self-tests (no local changes under scripts/ or .github/; pass --all or set MIMI_CHECK_ALL_SCRIPTS=1 to run)"
fi

lane_names+=("shared" "desktop-rust" "frontend")
lane_logs+=("$LOG_DIR/lane-shared.log" "$LOG_DIR/lane-desktop.log" "$LOG_DIR/lane-frontend.log")

(export CARGO_BUILD_JOBS="$LANE_CARGO_JOBS"; run_lane "shared" "$LOG_DIR/lane-shared.log" bash "$SCRIPT_DIR/shared/check-shared-core.sh") &
lane_pids+=($!)
(export CARGO_BUILD_JOBS="$LANE_CARGO_JOBS"; run_lane "desktop-rust" "$LOG_DIR/lane-desktop.log" run_desktop_rust_lane) &
lane_pids+=($!)
run_lane "frontend" "$LOG_DIR/lane-frontend.log" run_frontend_lane &
lane_pids+=($!)

failed=0
for i in "${!lane_pids[@]}"; do
  if ! wait "${lane_pids[$i]}"; then
    echo "=== FAILED LANE: ${lane_names[$i]} ===" >&2
    cat "${lane_logs[$i]}" >&2
    failed=1
  else
    echo "==> lane passed: ${lane_names[$i]}"
  fi
done
if [[ "$failed" -ne 0 ]]; then
  exit 1
fi

echo "==> git diff --check"
git diff --check
git diff --cached --check

echo "All checks passed."
