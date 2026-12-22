#!/usr/bin/env python3
"""Explicit, removable model cache for the isolated CI experiment, not Mimi app data."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import shutil
import tempfile
import urllib.request

HF = "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/"
MOZ = ("https://storage.googleapis.com/moz-fx-translations-data--303e-prod-translations-data/"
       "models/en-zh/llmaat_finetune10M_qe8_f2_ByQcSxGXQRqGi-UTxYE43g/exported/")
# filename, URL, download bytes, installed bytes, SHA-256 of installed file.
PACKS = {
    "asr-tiny": [("ggml-tiny-q5_1.bin", HF+"ggml-tiny-q5_1.bin", 32152673, 32152673,
                  "818710568da3ca15689e31a743197b520007872ff9576237bda97bd1b469c3d7")],
    "asr-base": [("ggml-base-q5_1.bin", HF+"ggml-base-q5_1.bin", 59707625, 59707625,
                  "422f1ae452ade6f30a004d7e5c6a43195e4433bc370bf23fac9cc591f01a8898")],
    "mt-en-zh": [
        (name, MOZ+name+".gz", wire, disk, sha) for name, wire, disk, sha in [
            ("model.enzh.intgemm.alphas.bin", 33375922, 43849787, "4e5accc141373565ddc8fa1565bceaa8d0c3482a82cab8131c719ebcc6c2157c"),
            ("lex.50.50.enzh.s2t.bin", 2536039, 4485184, "8575d8daa10e2dbff316dcdf8e1ce475357bcc2c92bdc63b736a2d5add22f681"),
            ("srcvocab.enzh.spm", 407784, 806952, "bd9b65504acc6d9726dd281f7defc2adb7c2c22d0688fe2f84697de25197c8c5"),
            ("trgvocab.enzh.spm", 425748, 772004, "aded6993c36e440284d11cec3f6b8aef9c0e43188a772d80be342a713adf223d"),
        ]
    ],
}


PACKS.update(json.loads(Path(__file__).with_name("cjk-packs.json").read_text()))


def digest(path):
    sha = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            sha.update(chunk)
    return sha.hexdigest()


def valid(path, files):
    return (path.is_dir() and not path.is_symlink()
            and all((path / name).is_file() and not (path / name).is_symlink()
                    and (path / name).stat().st_size == disk
                    and digest(path / name) == sha for name, _, _, disk, sha in files))


def download(url, dest, size):
    with urllib.request.urlopen(url, timeout=90) as src, dest.open("wb") as out:
        remaining = size
        while remaining:
            chunk = src.read(min(1024 * 1024, remaining))
            if not chunk:
                raise ValueError("truncated download")
            out.write(chunk)
            remaining -= len(chunk)
        if src.read(1):
            raise ValueError("download exceeds pinned size")


def install(root, pack):
    root.mkdir(parents=True, exist_ok=True)
    path = root / pack
    files = PACKS[pack]
    if valid(path, files):
        return
    if path.exists() or path.is_symlink():
        raise ValueError(f"Existing {pack} is invalid; remove it explicitly before reinstalling")
    with tempfile.TemporaryDirectory(prefix=f".{pack}-", dir=root) as temporary:
        staging = Path(temporary) / "ready"
        staging.mkdir()
        for name, url, wire, disk, sha in files:
            result = staging / name
            if url.endswith(".gz"):
                compressed = Path(temporary) / "download.gz"
                download(url, compressed, wire)
                with gzip.open(compressed, "rb") as src, result.open("wb") as out:
                    remaining = disk
                    while remaining:
                        chunk = src.read(min(1024 * 1024, remaining))
                        if not chunk:
                            raise ValueError("truncated decompression")
                        out.write(chunk)
                        remaining -= len(chunk)
                    if src.read(1):
                        raise ValueError("decompressed file exceeds pinned size")
                compressed.unlink()
            else:
                download(url, result, wire)
            if digest(result) != sha:
                raise ValueError(f"Checksum mismatch: {name}")
        staging.rename(path)


def remove(root, pack):
    path = root / pack
    if path.is_symlink():
        raise ValueError("Refusing to delete a symbolic link")
    if path.exists():
        if not path.is_dir():
            raise ValueError("Not a model directory")
        shutil.rmtree(path)


def status(root):
    return {pack: {"free": True, "api_key_required": False,
                   "download_bytes": sum(f[2] for f in files),
                   "installed_bytes": sum(f[3] for f in files),
                   "installed": valid(root / pack, files)}
            for pack, files in PACKS.items()}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True, help="Dedicated experiment-only directory")
    parser.add_argument("action", choices=["install", "remove", "status"])
    parser.add_argument("pack", choices=PACKS, nargs="?")
    args = parser.parse_args()
    if args.action == "status":
        print(json.dumps(status(args.cache), indent=2))
    elif args.pack is None:
        parser.error("install/remove requires a pack")
    else:
        (install if args.action == "install" else remove)(args.cache, args.pack)
