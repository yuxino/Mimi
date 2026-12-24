# English to Simplified Chinese offline caption experiment

This stand-alone Rust crate targets Mimi commit `64a8b101d89750ead6e389d2893e751c0f59b7ae`.
It uses the existing `mimi-runtime` event channel, pending-PCM gate and session
controller. It is outside app builds, settings, the provider catalog and the
release path. There is no automatic download, network service, API key,
microphone permission, or recording. Only Apple Silicon macOS and explicit
English system input to Simplified Chinese are admitted. Audio is injected in
tests. No live capture, signed desktop app or mobile build was tested.

## Reproduce locally

Check out the experiment branch or apply its patch to the base revision. Run from `scripts/experiments/offline-caption`.
The lab was tested with macOS arm64, Rust 1.95, Node 24.13, CMake and Apple
Clang. Cargo dependencies from the lockfile must already be cached for the
offline commands. Compile only code from trusted sources.

```sh
cargo fmt --check
cargo test --locked --offline -j 2
cargo clippy --locked --offline --all-targets --no-deps -- -D warnings
sh demo.sh /absolute/path/to/inputs
```

The first three commands need no model files. The last command builds the
local CPU engine from pinned source, prepares a local Node worker, verifies
the model cache, runs tests and replays the pinned public speech sample.
Provide these previously obtained inputs, outside the checkout.

| Relative path | Expected content |
| --- | --- |
| `blobs/` | Six original files named by `wire_name` in [pack.json](pack.json), including four gzip streams. Each source URL, length and both SHA-256 values are pinned there. |
| `whisper.tar.gz` | [whisper.cpp at 96ec4d9](https://codeload.github.com/ggml-org/whisper.cpp/tar.gz/96ec4d9823e9d0211944172da35f9f29134af990), SHA-256 `4d46e659151f31535b3947e322a58b0c604d3cbe93dfb284294e989a19d25ad7` |
| `bergamot.tgz` | [Bergamot 0.4.9](https://registry.npmjs.org/@browsermt/bergamot-translator/-/bergamot-translator-0.4.9.tgz), SHA-256 `9011be93222d839d7448ffdf00549d53ce8f541fd782ffc79779d1756397c41f` |

Archive regeneration or a different version of the same filename will fail
closed. Do not re-pin on a mismatch without reviewing provenance and quality.
The demo reads only the verified public WAV in that source archive. It feeds
100 ms frames in wall time, twice with a 1 s gap. It checks confirmed pairs
in the real controller, runs a small keyword check, reports word edits and
counts, then exercises cancellation and removal. No transcript is printed.
The test cache is temporary. The input cache is unchanged. Build outputs
remain under the lab’s `target/` directory. A custom Cargo target directory
relocates Rust artifacts only.

## Offline transfer between lab machines

One optional file can replace the entire `blobs/` directory. With the
original, previously obtained inputs, run the following on the source machine.

```sh
cargo run --release --offline --locked --bin bundle -- /path/to/inputs/blobs /path/to/english.mimipack
```

The writer verifies each input, uses a temporary file and refuses to overwrite
an existing destination. Only the six public model assets belong in this file.
Do not upload it or include it in a release. On a prepared test machine with
both pinned engine archives and cached build dependencies, use

```sh
sh demo.sh /path/to/engine-inputs /path/to/english.mimipack
```

The same `prepare` and `choose` paths handle the cache and single-file inputs.
The headerless v1 lab format is concatenation in the exact order of
[pack.json](pack.json). Two input encodings are accepted.

| Input | Bytes | Checks |
| --- | ---: | --- |
| Original wire files, four gzip members | 97,338,216 | Individual wire length and SHA-256 before bounded decompression, then disk length and SHA-256 |
| Already expanded files | 110,506,650 | Individual disk length and SHA-256, including the exact original shortlist |

Total length selects the reader. Names, boundaries and digests come only
from the compiled manifest. The expanded option lets a separate transport
deliver identical verified bytes with a different compression format.
A generic ZIP archive is not a supported input. Truncation, appended bytes,
wrong order, symlinks, corrupted payloads and cancellation are covered by tests.
The input file remains untouched and needs its own space in addition to the
installation budget. This is a local importer only. The app does not fetch
from community repositories, and there is no change to the service picker.

## Host contract

- Map one existing service picker action to `Desktop::choose`. Pass the
  explicit source, target and lane, a private app cache, a fresh cancellation
  flag and wire progress handler. Use an absolute developer-controlled Node
  path. The demo uses a local closure in place of the UI store. Only the host
  may commit a profile selection. It must return false on a stale request.
- Use `prepare` for an explicit repair or update. Set that request's cancel
  flag even while queued. The synchronous `cancel_install` also signals the
  active import. The current generation changes only after all six checks
  pass. An import failure leaves the receipt unchanged. A worker failure after
  a verified import does not roll back the on-disk generation. Selection
  remains unchanged on startup failure. A runtime error stops this lane and
  requires a user choice. There is no cloud fallback.
- A lease rechecks disk hashes. Shared leases block replacement and deletion.
  The presence check is intentionally cheap. The import requires a complete
  new generation plus 256 MiB spare. The live gate estimates free plus
  inactive pages and requires 1536 MiB before loading either worker. One
  active session per process is allowed. These are preliminary checks, not
  hard memory limits. Production needs pressure notifications, recovery
  of orphaned staging directories and durable rollback after a crash.
- Pass only mono 16 kHz signed little-endian PCM16 in packets up to 100 ms.
  Retry a full 32-packet queue with the same data or stop. No implicit drops.
  Voice detection uses 32 ms frames, 256 ms minimum voiced time, up to
  256 ms padding, 608 ms of trailing silence and a 12 s maximum segment.
  The last partial VAD frame is zero padded. This lab emits confirmed pairs
  only. On clear, Mimi's content revision discards stale replies. Cancel
  aborts inference. Finish drains the tail with a six-second deadline.
- Numeric literals are copied without translation. Other results with no
  Han characters or an identical echo fail the lane. Names, mixed speech
  and numbers in context need separate evaluation. No language
  detection or other language direction is promised.
- The worker protocol is private to the pinned 0.4.9 release. Transferring
  ArrayBuffers to one worker avoids keeping the parent model cache. The
  JS network guard blocks ordinary socket and fetch entry points. It is not
  an operating-system sandbox. The executable locates local scripts at its
  compile-time source path and must be rebuilt after moving the checkout.

## Distribution boundary

This patch contains only experiment source, lockfile and metadata. The model
payloads, Node binary, WASM, native libraries and WAV are not included.
[Whisper](https://github.com/openai/whisper#license),
[whisper.cpp](https://github.com/ggml-org/whisper.cpp/blob/96ec4d9823e9d0211944172da35f9f29134af990/LICENSE)
and [Silero](https://github.com/snakers4/silero-vad) use MIT terms.
[Mozilla's model repository](https://github.com/mozilla/translations) and
[Bergamot](https://github.com/browsermt/bergamot-translator) identify MPL 2.0.
Before redistributing, review the exact modifiable source for the exported
model files and WASM, notices, runtime dependencies and modifications under
[the MPL](https://www.mozilla.org/en-US/MPL/2.0/). This package is restricted
to local evaluation as an engineering choice.

## Local measurements

On one Apple M5 Mac, 16 GB, CPU only, four ASR threads, a wall-time replay
with the transfer worker yielded six confirmed pairs. The first arrived at
3.20 s from the start of feeding audio, with 360 ms spent draining the last
utterance at EOF. Node peaked at 681 MiB. The sampled maximum of the sum of
simultaneous resident sizes was 796 MiB across the demo, engine and Node.
RSS can double-count shared pages. The samples were taken every 40 ms plus
overhead and may miss short peaks. Repeat after building the demo above
with the default Cargo target directory.

```sh
python3 -B measure_rss.py target/release/demo /absolute/path/to/inputs/blobs "$(command -v node)"
```

The optional Darwin probe uses libproc to read process names and RSS only
inside the new demo process group. The input was one 11 s public recording,
repeated once. Zero normalized word edits on this fixture do not estimate
corpus accuracy. A keyword match is not semantic evaluation. Real cancellation
was checked after queueing packets. In-flight translation cancellation and
numeric literals are covered by injected backend tests.

Downloads total 97,338,216 bytes, with 110,506,650 bytes of installed models.
Those numbers exclude Node, source/build tools, the native engine, WASM,
library packaging and temporary copies. The original GCS shortlist pinned
in the manifest has 4,485,184 uncompressed bytes. A different Firefox file
has the same name and 6,506,248 bytes. It must not be substituted silently.
