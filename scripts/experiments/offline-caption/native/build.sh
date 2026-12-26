#!/bin/sh
# Run in the offline-caption crate. No source or weights are fetched here.
set -eu
case "${1-}" in
    /*) [ "$#" -eq 1 ] && [ -f "$1" ] || exit 2 ;;
    *) echo "usage: native/build.sh /absolute/path/to/whisper.tar.gz" >&2; exit 2 ;;
esac

# ggml-org/whisper.cpp 96ec4d9823e9d0211944172da35f9f29134af990 (codeload)
sha=4d46e659151f31535b3947e322a58b0c604d3cbe93dfb284294e989a19d25ad7
if command -v sha256sum >/dev/null 2>&1; then
    digest=$(sha256sum < "$1")
else
    digest=$(shasum -a 256 < "$1")
fi
[ "${digest%% *}" = "$sha" ] || { echo "whisper.cpp SHA-256 mismatch" >&2; exit 1; }

case "$(uname -s)" in
    Darwin) origin='@loader_path' ;;
    Linux) origin='$ORIGIN' ;;
    *) echo "unsupported lab host" >&2; exit 1 ;;
esac
mkdir -p target/native/whisper
tar -xzf "$1" --strip-components=1 -C target/native/whisper
cmake -S target/native/whisper -B target/native/build -DCMAKE_BUILD_TYPE=Release \
    -DBUILD_SHARED_LIBS=ON -DCMAKE_BUILD_WITH_INSTALL_RPATH=ON \
    -DCMAKE_INSTALL_RPATH="$origin" -DWHISPER_BUILD_EXAMPLES=OFF \
    -DWHISPER_BUILD_TESTS=OFF -DWHISPER_BUILD_SERVER=OFF \
    -DGGML_NATIVE=OFF -DGGML_METAL=OFF -DGGML_CCACHE=OFF
cmake --build target/native/build --target whisper -j 4
"${CXX:-c++}" -std=c++17 -O2 -Itarget/native/whisper/include -Itarget/native/whisper/ggml/include \
    native/engine.cpp -Ltarget/native/build/bin "-Wl,-rpath,$origin/native/build/bin" \
    -lwhisper -o target/engine
