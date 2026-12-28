"""Record the narration for the motion-graphics video lessons.

Usage: python scripts/tts/build-voice.py <model.onnx> <voices.bin> [ids...] [--voice af_heart] [--speed 0.95]

Reads src/content/videos/<id>.json, synthesises every narration beat with Kokoro-82M (Apache-2.0)
through kokoro-onnx, joins the beats with short pauses, and writes
  public/lessons/<id>.ogg          Opus, mono, 32 kbit/s
  public/lessons/<id>.timing.json  start of every scene and beat, plus a hash of the script
  src/content/videos/manifest.json which modules have a recorded video, and how long it is.
Beats are cached in .tts-cache/ by voice, speed and text, so editing one line re-records one line.
Run locally (not in CI); it needs ffmpeg and `pip install kokoro-onnx soundfile`.
"""
import argparse, hashlib, json, os, subprocess, sys
import numpy as np
import soundfile as sf

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
VID = os.path.join(ROOT, 'src', 'content', 'videos')
OUT = os.path.join(ROOT, 'public', 'lessons')
CACHE = os.path.join(ROOT, '.tts-cache')
SR = 24000
GAP_BEAT, GAP_SCENE, GAP_CHAPTER, TAIL = 0.38, 0.75, 1.1, 1.2


def script_hash(beats):
    """Same FNV-1a as scriptHash() in src/lib/mg.ts (over UTF-16 code units)."""
    h = 0x811C9DC5
    for s in beats:
        b = s.encode('utf-16-le')
        for i in range(0, len(b), 2):
            h ^= b[i] | (b[i + 1] << 8)
            h = (h * 0x01000193) & 0xFFFFFFFF
        h ^= 0x1F
        h = (h * 0x01000193) & 0xFFFFFFFF
    return format(h, '08x')


def spoken(text):
    """Small pronunciation fixes; captions keep the written form."""
    for a, b in [('max_tokens', 'max tokens'), ('Qwen', 'Kwen'), ('JSON', 'Jason')]:
        text = text.replace(a, b)
    return text


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('model'); ap.add_argument('voices'); ap.add_argument('ids', nargs='*')
    ap.add_argument('--voice', default='am_michael'); ap.add_argument('--speed', type=float, default=1.0)
    a = ap.parse_args()
    from kokoro_onnx import Kokoro
    k = Kokoro(a.model, a.voices)
    ids = a.ids or sorted(f[:-5] for f in os.listdir(VID) if f.endswith('.json') and f not in ('manifest.json', 'practice.json', 'cases.json'))
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(os.path.join(CACHE, a.voice), exist_ok=True)
    man_path = os.path.join(VID, 'manifest.json')
    manifest = json.load(open(man_path)) if os.path.exists(man_path) else {}
    qz_path = os.path.join(VID, 'practice.json')
    quizzes = json.load(open(qz_path)) if os.path.exists(qz_path) else {}
    for vid in ids:
        v = json.load(open(os.path.join(VID, vid + '.json')))
        pcm, t, scenes, beats_all = [], 0.0, [], []
        first = True
        for ch in v['chapters']:
            for sc in ch['scenes']:
                gap = 0.0 if first else (GAP_CHAPTER if sc['kind'] == 'chapter' else GAP_SCENE)
                first = False
                pcm.append(np.zeros(int(gap * SR), dtype=np.float32)); t += gap
                start, beats = t, []
                for bi, text in enumerate(sc['say']):
                    if bi:
                        pcm.append(np.zeros(int(GAP_BEAT * SR), dtype=np.float32)); t += GAP_BEAT
                    beats_all.append(text)
                    key = hashlib.sha1(f'{a.speed}|{spoken(text)}'.encode()).hexdigest()
                    cp = os.path.join(CACHE, a.voice, key + '.npy')
                    if os.path.exists(cp):
                        audio = np.load(cp)
                    else:
                        audio, sr = k.create(spoken(text), voice=a.voice, speed=a.speed, lang='en-us')
                        assert sr == SR
                        audio = audio.astype(np.float32)
                        np.save(cp, audio)
                    beats.append(round(t, 3))
                    pcm.append(audio); t += len(audio) / SR
                scenes.append({'start': round(start, 3), 'end': round(t, 3), 'beats': beats})
        pcm.append(np.zeros(int(TAIL * SR), dtype=np.float32)); t += TAIL
        for i in range(len(scenes) - 1):
            scenes[i]['end'] = scenes[i + 1]['start']  # pictures hold through the pause
        scenes[-1]['end'] = round(t, 3)
        wav = os.path.join(CACHE, vid + '.wav')
        sf.write(wav, np.concatenate(pcm), SR)
        ogg = os.path.join(OUT, vid + '.ogg')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11',
                        '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', '32k', '-application', 'voip', ogg], check=True)
        timing = {'id': vid, 'voice': a.voice, 'duration': round(t, 3), 'hash': script_hash(beats_all), 'scenes': scenes}
        json.dump(timing, open(os.path.join(OUT, vid + '.timing.json'), 'w'), separators=(',', ':'))
        manifest[vid] = {'module': v['module'], 'n': v['n'], 'title': v['title'], 'chapters': len(v['chapters']), 'duration': round(t, 1), 'hash': timing['hash'], 'bytes': os.path.getsize(ogg)}
        if v.get('activities'):
            quizzes[vid] = {'quiz': v['activities']['quiz'], 'cards': v['activities']['cards']}
        print(f'{vid}: {t / 60:.1f} min, {len(scenes)} scenes, {len(beats_all)} beats, {os.path.getsize(ogg) / 1e6:.1f} MB', flush=True)
    json.dump(dict(sorted(manifest.items())), open(man_path, 'w'), indent=1)
    json.dump(dict(sorted(quizzes.items())), open(qz_path, 'w'), ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    sys.exit(main())
