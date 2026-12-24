#!/bin/sh
# Run only from this crate in a trusted, fresh developer checkout.
# Requires previously acquired public inputs. No downloads, credentials or capture.
set -eu
[ "$(uname -sm)" = "Darwin arm64" ] || { echo "requires Apple Silicon macOS" >&2; exit 2; }
[ "$#" = 1 ] && [ -d "$1/blobs" ] || { echo "usage: sh demo.sh /path/to/inputs" >&2; exit 2; }
inputs=$(cd "$1" && pwd -P)
cd "$(dirname "$0")"
node=$(command -v node)
case "$node" in /*) ;; *) exit 2 ;; esac
digest=$(shasum -a 256 <"$inputs/bergamot.tgz")
[ "${digest%% *}" = "9011be93222d839d7448ffdf00549d53ce8f541fd782ffc79779d1756397c41f" ] ||
    { echo "Bergamot SHA-256 mismatch" >&2; exit 1; }
sh native/build.sh "$inputs/whisper.tar.gz"
mkdir -p target/mt
tar -xzf "$inputs/bergamot.tgz" -C target/mt
# 0.4.9 worker uses require() under an ESM package. Scope it as CommonJS.
printf '%s\n' '{"type":"commonjs"}' >target/mt/package/worker/package.json
export CARGO_NET_OFFLINE=true
cargo test --offline --locked -j 2
cargo run --offline --locked --release -j 2 --bin demo -- "$inputs/blobs" "$node"
