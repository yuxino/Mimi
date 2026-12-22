#!/usr/bin/env python3
"""Small, reproducible CPU-only English ASR and English->Chinese translation smoke benchmark."""
import argparse
from array import array
import json
import math
from pathlib import Path
import random
import re
import statistics
import subprocess
import sys
import time
import wave

from packs import PACKS, valid


def words(text):
    return re.findall(r"[a-z0-9]+(?:'[a-z]+)?", text.lower().replace("’", "'"))


def edit_distance(reference, hypothesis):
    row = list(range(len(hypothesis) + 1))
    for i, a in enumerate(reference, 1):
        next_row = [i]
        for j, b in enumerate(hypothesis, 1):
            next_row.append(min(row[j]+1, next_row[-1]+1, row[j-1]+(a != b)))
        row = next_row
    return row[-1]


def noise(src, dest):
    # Controlled 10 dB SNR white noise, not a substitute for real livestream noise.
    with wave.open(str(src), 'rb') as f:
        params = f.getparams()
        samples = array('h', f.readframes(f.getnframes()))
    if sys.byteorder != 'little':
        samples.byteswap()
    assert params.nchannels == 1 and params.sampwidth == 2
    rng = random.Random(2026)
    values = [rng.gauss(0, 1) for _ in samples]
    gain = math.sqrt(sum(s*s for s in samples) / (10 * sum(n*n for n in values)))
    noisy = array('h', (max(-32768, min(32767, round(s+n*gain))) for s, n in zip(samples, values)))
    if sys.byteorder != 'little':
        noisy.byteswap()
    with wave.open(str(dest), 'wb') as f:
        f.setparams(params)
        f.writeframes(noisy.tobytes())


def fixtures(parquet, jfk, directory):
    import pyarrow.parquet as pq
    rows = pq.read_table(parquet, columns=['id', 'audio', 'text']).to_pylist()
    ids = ['1272-128104-0000','1272-128104-0001','1272-128104-0005',
           '1272-128104-0008','1272-128104-0012','1272-128104-0013']
    indexed = {r['id']: r for r in rows}
    result = []
    for identifier in ids:
        r = indexed[identifier]
        source = directory / (identifier + '.flac')
        source.write_bytes(r['audio']['bytes'])
        wav = directory / (identifier + '.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(source), '-ac', '1',
                        '-ar', '16000', '-c:a', 'pcm_s16le', str(wav)], check=True)
        result.append((identifier, 'clean', wav, r['text']))
        if identifier in ids[:2]:
            noisy = directory / (identifier + '-noisy.wav')
            noise(wav, noisy)
            result.append((identifier+'-noise', 'noise_10db', noisy, r['text']))
    result.append(('jfk', 'clean', jfk,
                   "And so my fellow Americans ask not what your country can do for you ask what you can do for your country"))
    return result


def run(args):
    args.output.mkdir(parents=True, exist_ok=True)
    inputs = fixtures(args.parquet, args.jfk, args.output)
    details = []
    for pack in ('asr-tiny', 'asr-base'):
        assert valid(args.cache / pack, PACKS[pack]), f"Install {pack} first"
        model = args.cache / pack / PACKS[pack][0][0]
        for identifier, condition, audio, reference in inputs:
            with wave.open(str(audio), 'rb') as f:
                duration = f.getnframes()/f.getframerate()
            prefix = args.output / (pack+'-'+identifier)
            start = time.monotonic()
            subprocess.run([str(args.whisper), '-m', str(model), '-f', str(audio),
                            '-l','en','-t','4','-ng','-otxt','-of',str(prefix)],
                           check=True, capture_output=True, timeout=90)
            elapsed = time.monotonic() - start
            hypothesis = prefix.with_suffix('.txt').read_text().strip()
            ref = words(reference)
            row = dict(pack=pack, id=identifier, condition=condition, seconds=round(duration,3),
                       elapsed=round(elapsed,3), rtf=round(elapsed/duration,3),
                       words=len(ref), errors=edit_distance(ref, words(hypothesis)),
                       reference=reference, hypothesis=hypothesis)
            details.append(row)
            print(json.dumps(row), flush=True)
    summary = {}
    for pack in ('asr-tiny','asr-base'):
        summary[pack] = {}
        for condition in ('clean','noise_10db'):
            group = [r for r in details if r['pack']==pack and r['condition']==condition]
            summary[pack][condition] = dict(
                samples=len(group), wer=round(sum(r['errors'] for r in group)/sum(r['words'] for r in group),4),
                median_rtf=round(statistics.median(r['rtf'] for r in group),3),
                median_elapsed_s=round(statistics.median(r['elapsed'] for r in group),3))
    result = {'note':'Cold CLI wall-clock including model loading; fixed English; not live streaming.',
              'asr':summary,'details':details}
    (args.output/'asr.json').write_text(json.dumps(result, indent=2))
    print(json.dumps(summary, indent=2))


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for option in ('cache','parquet','whisper','jfk','output'):
        parser.add_argument('--'+option, required=True, type=Path)
    run(parser.parse_args())
