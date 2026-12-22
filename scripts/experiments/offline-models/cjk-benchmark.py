#!/usr/bin/env python3
"""CJK speech benchmark on pinned public FLEURS clips; no user recordings."""
import argparse
import concurrent.futures
import json
from pathlib import Path
import statistics
import subprocess
import time
import unicodedata
import urllib.request
import wave

from benchmark import edit_distance
from packs import PACKS, digest, valid
from opencc import OpenCC

SIMPLIFY = OpenCC("t2s")

FIXTURES = json.loads(Path(__file__).with_name('cjk-fixtures.json').read_text())
LANGUAGES = {'ja_jp': 'ja', 'ko_kr': 'ko', 'cmn_hans_cn': 'zh'}
REVISION = 'c170aa8edef91f66587fc80354e143dfcc7aaaa6'


def chars(text):
    return [c for c in unicodedata.normalize('NFKC', text).casefold()
            if unicodedata.category(c)[0] not in ('P', 'Z', 'C')]


def fetch(url, limit):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=45) as response:
                data = response.read(limit + 1)
            if len(data) > limit:
                raise ValueError('Public fixture response exceeded expected size limit')
            return data
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)


def audio_for(fixture, directory, rows):
    path = directory / fixture['file']
    if not path.exists():
        row = rows[fixture['config']][fixture['row']]
        if row['id'] != fixture['id'] or row['raw_transcription'] != fixture['text']:
            raise ValueError('FLEURS row has changed')
        url = row['audio'][0]['src']
        prefix = 'https://datasets-server.huggingface.co/assets/mteb/fleurs/--/' + REVISION + '/--/'
        if not url.startswith(prefix):
            raise ValueError('FLEURS revision has changed')
        raw = fetch(url, fixture['size'])
        path.write_bytes(raw)
    if path.stat().st_size != fixture['size'] or digest(path) != fixture['sha256']:
        raise ValueError(f'Fixture checksum mismatch: {path.name}')
    return path


def infer(whisper, model, audio, language, prefix, translate=False):
    start = time.monotonic()
    cmd = [str(whisper), '-m', str(model), '-f', str(audio), '-l', language,
           '-t', '4', '-ng', '-otxt', '-of', str(prefix)]
    if translate:
        cmd.append('-tr')
    subprocess.run(cmd, check=True, capture_output=True, timeout=120)
    return prefix.with_suffix('.txt').read_text().strip(), round(time.monotonic()-start, 3)


def run(args):
    args.output.mkdir(parents=True, exist_ok=True)
    args.audio.mkdir(parents=True, exist_ok=True)
    dataset = 'https://datasets-server.huggingface.co/first-rows?dataset=mteb%2Ffleurs&config='
    missing = sorted({f['config'] for f in FIXTURES if not (args.audio / f['file']).exists()})
    def lookup(config):
        state = json.loads(fetch(dataset + config + '&split=test', 8_000_000))
        return config, {r['row_idx']: r['row'] for r in state['rows']}
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        rows = dict(pool.map(lookup, missing))
        audio_paths = list(pool.map(lambda f: audio_for(f, args.audio, rows), FIXTURES))
    details = []
    for pack in ('asr-tiny','asr-base'):
        assert valid(args.cache / pack, PACKS[pack]), f'Install {pack} first'
        model = args.cache / pack / PACKS[pack][0][0]
        for fixture, original in zip(FIXTURES, audio_paths):
            audio = args.audio / (original.stem + '-16k.wav')
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(original),'-ar','16000','-ac','1',
                            '-c:a','pcm_s16le',str(audio)],check=True)
            with wave.open(str(audio),'rb') as f:
                duration = round(f.getnframes()/f.getframerate(),3)
            lang = LANGUAGES[fixture['config']]
            prefix = args.output / f"{pack}-{fixture['id']}-{lang}"
            text, elapsed = infer(args.whisper, model, audio, lang, prefix)
            ref = chars(fixture['text'])
            row = dict(pack=pack,language=lang,id=fixture['id'],reference=fixture['text'],
                       hypothesis=text,chars=len(ref),errors=edit_distance(ref,chars(text)),
                       audio_s=duration,elapsed_s=elapsed,rtf=round(elapsed/duration,3))
            if lang == "zh":
                simplified_ref = chars(SIMPLIFY.convert(fixture["text"]))
                row.update(simplified_chars=len(simplified_ref), simplified_errors=edit_distance(simplified_ref, chars(SIMPLIFY.convert(text))))
            if lang =='ja':
                english, seconds = infer(args.whisper,model,audio,lang,
                                         prefix.with_name(prefix.name+'-en'),translate=True)
                row.update(speech_to_english=english,speech_to_english_s=seconds)
            details.append(row)
            print(json.dumps(row,ensure_ascii=False),flush=True)
    summary = {}
    for pack in ('asr-tiny','asr-base'):
        summary[pack] = {}
        for lang in LANGUAGES.values():
            group=[r for r in details if r['pack']==pack and r['language']==lang]
            summary[pack][lang]=dict(samples=len(group),cer=round(sum(r['errors'] for r in group)/sum(r['chars'] for r in group),4),
                                    median_rtf=round(statistics.median(r['rtf'] for r in group),3),
                                    median_elapsed_s=round(statistics.median(r['elapsed_s'] for r in group),3))
            if lang == 'zh':
                summary[pack][lang]['simplified_cer']=round(sum(r['simplified_errors'] for r in group)/sum(r['simplified_chars'] for r in group),4)
    out={'note':'Cold CLI, fixed language; NFKC casefold CER ignores punctuation/whitespace; script variants count as differences.',
         'asr':summary,'details':details}
    (args.output/'cjk-asr.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
    print(json.dumps(summary,indent=2))


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for arg in ('cache','audio','whisper','output'):
        p.add_argument('--'+arg,type=Path,required=True)
    run(p.parse_args())
