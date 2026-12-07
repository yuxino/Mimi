#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/../.."

# Independent crates share only compilation output. Relative default paths
# also work with Windows Cargo invoked from Git Bash.
export CARGO_TARGET_DIR="${MIMI_SHARED_CARGO_TARGET_DIR:-shared/target}"
python_command="${MIMI_PYTHON:-python3}"
if [[ -z "${MIMI_PYTHON:-}" && "${OS:-}" == "Windows_NT" ]]; then
  python_command=python
fi

tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

(
"$python_command" -B scripts/providers/sync-provider-copy.py --check
"$python_command" -B scripts/providers/sync-provider-copy-test.py
) >"$tmp_dir/copy.log" 2>&1 &
p_copy=$!

(
"$python_command" -B scripts/shared/check-shared-runtime.py
"$python_command" -B scripts/ci/check-repo-invariants.py
) >"$tmp_dir/runtime.log" 2>&1 &
p_runtime=$!

(
"$python_command" -B scripts/shared/check-shared-runtime-test.py
"$python_command" -B scripts/ci/check-repo-invariants-test.py
) >"$tmp_dir/runtime-test.log" 2>&1 &
p_runtime_test=$!

(
"$python_command" -B scripts/shared/shared-core-native-test.py
for manifest in shared/mimi-core/Cargo.toml shared/mimi-runtime/Cargo.toml shared/mimi-android-jni/Cargo.toml scripts/updates/updater-signature-verifier/Cargo.toml; do
  cargo fmt --manifest-path "$manifest" -- --check
done
) >"$tmp_dir/native-fmt.log" 2>&1 &
p_native_fmt=$!

failed=0
for entry in "copy:$p_copy" "runtime:$p_runtime" "runtime-test:$p_runtime_test" "native-fmt:$p_native_fmt"; do
  name="${entry%%:*}"
  pid="${entry##*:}"
  if ! wait "$pid"; then
    echo "FAILED shared precheck: $name" >&2
    cat "$tmp_dir/$name.log" >&2
    failed=1
  else
    cat "$tmp_dir/$name.log"
  fi
done
if [[ "$failed" -ne 0 ]]; then
  exit 1
fi

manifests=(
  shared/mimi-core/Cargo.toml
  shared/mimi-runtime/Cargo.toml
  shared/mimi-android-jni/Cargo.toml
  scripts/updates/updater-signature-verifier/Cargo.toml
)
for manifest in "${manifests[@]}"; do
  cargo clippy --locked --manifest-path "$manifest" --all-targets -- -D warnings
  cargo test --locked --manifest-path "$manifest" --no-run
done

test_pids=()
test_names=()
test_logs=()
for i in "${!manifests[@]}"; do
  manifest="${manifests[$i]}"
  log="$tmp_dir/test-$i.log"
  test_names+=("$manifest")
  test_logs+=("$log")
  cargo test --locked --manifest-path "$manifest" >"$log" 2>&1 &
  test_pids+=($!)
done

for i in "${!test_pids[@]}"; do
  if ! wait "${test_pids[$i]}"; then
    echo "FAILED shared tests: ${test_names[$i]}" >&2
    cat "${test_logs[$i]}" >&2
    failed=1
  else
    cat "${test_logs[$i]}"
  fi
done
if [[ "$failed" -ne 0 ]]; then
  exit 1
fi
