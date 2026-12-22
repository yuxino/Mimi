#!/usr/bin/env bash
# The only entry point which intentionally downloads the experiment's model packs.
set -euo pipefail
script="$(cd "$(dirname "$0")" && pwd)"
work="${1:?Supply a dedicated empty experiment directory}"
mkdir -p "$work"
work="$(cd "$work" && pwd)"
mkdir -p "$work/results"
python -B "$script/test_packs.py"

# Fixed upstream revision; no model binaries are committed.
git clone --depth 1 --branch v1.9.6 https://github.com/ggml-org/whisper.cpp.git "$work/whisper"
test "$(git -C "$work/whisper" rev-parse HEAD)" = 96ec4d9823e9d0211944172da35f9f29134af990
cmake -S "$work/whisper" -B "$work/whisper-build" -DCMAKE_BUILD_TYPE=Release -DWHISPER_BUILD_TESTS=OFF -DWHISPER_BUILD_SERVER=OFF -DGGML_NATIVE=OFF
cmake --build "$work/whisper-build" --target whisper-cli -j 4

curl -fsSL --retry 2 https://huggingface.co/datasets/hf-internal-testing/librispeech_asr_dummy/resolve/main/clean/validation-00000-of-00001.parquet -o "$work/sample.parquet"
echo "4e69a06fa5edc90921e5e7e39a7084881f8b3ed9c805c574f4f39c6fde27c603  $work/sample.parquet" | sha256sum -c
curl -fsSL --retry 2 https://registry.npmjs.org/@browsermt/bergamot-translator/-/bergamot-translator-0.4.9.tgz -o "$work/bergamot.tgz"
echo "9011be93222d839d7448ffdf00549d53ce8f541fd782ffc79779d1756397c41f  $work/bergamot.tgz" | sha256sum -c
mkdir -p "$work/bergamot"
tar -xzf "$work/bergamot.tgz" -C "$work/bergamot"
# Upstream 0.4.9 Node worker uses CommonJS while its parent package uses ESM.
printf '{"type":"commonjs"}\n' > "$work/bergamot/package/worker/package.json"

for pack in asr-tiny asr-base mt-en-zh; do
  python -B "$script/packs.py" --cache "$work/cache" install "$pack"
done
python -B "$script/packs.py" --cache "$work/cache" status > "$work/results/pack-sizes.json"
python -B "$script/benchmark.py" --cache "$work/cache" --parquet "$work/sample.parquet" \
  --whisper "$work/whisper-build/bin/whisper-cli" --jfk "$work/whisper/samples/jfk.wav" --output "$work/results"
timeout 120 node "$script/translate.mjs" "$work/bergamot/package" "$work/cache/mt-en-zh" "$script/translation-cases.json" > "$work/results/mt.jsonl"
# Multi-language ASR and two-stage Chinese translation; model packs are optional.
for pack in mt-ja-en-base-memory mt-ja-en-tiny mt-ko-en-base-memory; do
  python -B "$script/packs.py" --cache "$work/cache" install "$pack"
done
python -B "$script/packs.py" --cache "$work/cache" status > "$work/results/cjk-pack-sizes.json"
python -B "$script/cjk-benchmark.py" --cache "$work/cache" --audio "$work/cjk-audio" \
  --whisper "$work/whisper-build/bin/whisper-cli" --output "$work/results"
timeout 240 node "$script/cjk-translate.mjs" "$work/bergamot/package" "$work/cache" \
  "$script/cjk-translation-cases.json" "$work/results/cjk-asr.json" > "$work/results/cjk-mt.jsonl"
python -B "$script/packs.py" --cache "$work/cache" remove mt-ja-en-tiny
python -B "$script/packs.py" --cache "$work/cache" status > "$work/results/after-remove-ja-tiny.json"
python - "$work/results/after-remove-ja-tiny.json" <<'PY2'
import json,sys
s=json.load(open(sys.argv[1]))
assert not s['mt-ja-en-tiny']['installed']
assert s['mt-ja-en-base-memory']['installed'] and s['mt-en-zh']['installed']
assert s['mt-ko-en-base-memory']['installed']
PY2
for pack in mt-ja-en-base-memory mt-ko-en-base-memory; do
  python -B "$script/packs.py" --cache "$work/cache" remove "$pack"
done
# Test removal without affecting the other language pack. All models remain optional.
python -B "$script/packs.py" --cache "$work/cache" remove asr-tiny
python -B "$script/packs.py" --cache "$work/cache" status > "$work/results/after-remove-one.json"
python - "$work/results/after-remove-one.json" <<'PY'
import json,sys
s=json.load(open(sys.argv[1]))
assert not s['asr-tiny']['installed']
assert s['asr-base']['installed'] and s['mt-en-zh']['installed']
PY
for pack in asr-base mt-en-zh; do
  python -B "$script/packs.py" --cache "$work/cache" remove "$pack"
done
python -B "$script/packs.py" --cache "$work/cache" status > "$work/results/after-remove-all.json"
python - "$work/results/after-remove-all.json" <<'PY'
import json,sys
assert not any(x['installed'] for x in json.load(open(sys.argv[1])).values())
PY
