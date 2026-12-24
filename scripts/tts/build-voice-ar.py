"""Record the Arabic narration (Egyptian, English terms) for the video lessons.

Usage: python scripts/tts/build-voice-ar.py <VoiceTut-TTS folder> [ids...] [--steps 16] [--dtype bfloat16] [--device cpu|cuda]

Reads src/content/ar/videos/<id>.json (see scripts/i18n/video-strings.mjs) and speaks every beat with
the built-in "Ramy" voice of VoiceTut-TTS (https://huggingface.co/mohammedaly22/VoiceTut-TTS). It is
fine-tuned from OmniVoice, whose weights are CC-BY-NC: personal and non-commercial use only.
Writes public/lessons/ar/<id>.ogg, <id>.timing.json and src/content/ar/manifest.json.
Beats are cached in .tts-cache/ramy, so a stopped run continues and editing one line re-records one line.
Needs ffmpeg, `pip install voicetut-tts soundfile` and OmniVoice from its GitHub repository.
"""
import argparse, hashlib, importlib.util, json, os, re, subprocess, sys, time
import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('build_voice', os.path.join(HERE, 'build-voice.py'))
en = importlib.util.module_from_spec(spec); spec.loader.exec_module(en)
ROOT = en.ROOT
VID = os.path.join(ROOT, 'src', 'content', 'ar', 'videos')
MAN = os.path.join(ROOT, 'src', 'content', 'ar', 'manifest.json')
OUT = os.path.join(ROOT, 'public', 'lessons', 'ar')
CACHE = os.path.join(ROOT, '.tts-cache', 'ramy')
SR = 24000


def spoken(text):
    """Pronunciation fixes; captions keep the written form."""
    for a, b in [('JSON', 'Jason'), ('Qwen', 'Kwen'), ('max_tokens', 'max tokens'), ('CLAUDE.md', 'Claude dot M D'), ('AGENTS.md', 'agents dot M D')]:
        text = text.replace(a, b)
    text = re.sub(r'[“”"*\u200e\u200f\u2066\u2069]', '', text)
    return re.sub(r'(ال|لل)ـ ', r'\1 ', text).replace('ـ', '')


def key(text, steps):
    return hashlib.sha1(f'{steps}|{spoken(text)}'.encode()).hexdigest()


def beats_of(v):
    return [b for c in v['chapters'] for s in c['scenes'] for b in s['say']]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('model'); ap.add_argument('ids', nargs='*')
    ap.add_argument('--steps', type=int, default=16); ap.add_argument('--batch', type=int, default=4)
    ap.add_argument('--dtype', default='bfloat16'); ap.add_argument('--device', default='cpu')
    a = ap.parse_args()
    ids = a.ids or sorted(f[:-5] for f in os.listdir(VID) if f.endswith('.json'))
    vids = {i: json.load(open(os.path.join(VID, i + '.json'), encoding='utf-8')) for i in ids}
    os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True)
    path = lambda t: os.path.join(CACHE, key(t, a.steps) + '.npy')
    state = {}

    def record(texts):
        if not state:
            from voicetut_tts import VoiceTutTTS
            from voicetut_tts.engine import resolve_language
            tts = VoiceTutTTS.from_pretrained(a.model, device=a.device, dtype=a.dtype)
            assert tts.sampling_rate == SR
            spk = tts.registry.get('Ramy')
            state.update(tts=tts, lang=resolve_language(tts.language),
                         prompt=tts.model.create_voice_clone_prompt(ref_audio=spk.audio_path, ref_text=spk.reference_text))
        tts = state['tts']
        norm = [tts.normalizer.normalize(spoken(t), language=tts.language) for t in texts]
        for t, w in zip(texts, tts.model.generate(text=norm, language=state['lang'], voice_clone_prompt=state['prompt'], num_step=a.steps)):
            tmp = path(t) + '.tmp.npy'
            np.save(tmp, np.asarray(w, dtype=np.float32)); os.replace(tmp, path(t))

    for vid, v in vids.items():
        # Similar lengths together: a batch is padded to its longest line.
        todo = sorted({b for b in beats_of(v) if not os.path.exists(path(b))}, key=len)
        t0 = time.time()
        for i in range(0, len(todo), a.batch):
            record(todo[i:i + a.batch])
            print(f'{vid}: {min(i + a.batch, len(todo))}/{len(todo)} lines, {time.time() - t0:.0f}s', flush=True)
        assemble(vid, v, lambda t: np.load(path(t)))


def assemble(vid, v, audio_of):
    pcm, t, scenes, first = [], 0.0, [], True

    def silence(sec):
        nonlocal t
        pcm.append(np.zeros(int(sec * SR), dtype=np.float32)); t += sec

    for ch in v['chapters']:
        for sc in ch['scenes']:
            silence(0.0 if first else (en.GAP_CHAPTER if sc['kind'] == 'chapter' else en.GAP_SCENE))
            first, start, beats = False, t, []
            for i, text in enumerate(sc['say']):
                if i:
                    silence(en.GAP_BEAT)
                beats.append(round(t, 3))
                w = audio_of(text); pcm.append(w); t += len(w) / SR
            scenes.append({'start': round(start, 3), 'end': round(t, 3), 'beats': beats})
    silence(en.TAIL)
    for i in range(len(scenes) - 1):
        scenes[i]['end'] = scenes[i + 1]['start']  # pictures hold through the pause
    scenes[-1]['end'] = round(t, 3)
    wav, ogg = os.path.join(CACHE, vid + '.wav'), os.path.join(OUT, vid + '.ogg')
    sf.write(wav, np.concatenate(pcm), SR)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11',
                    '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', '32k', '-application', 'voip', ogg], check=True)
    os.remove(wav)
    timing = {'id': vid, 'voice': 'Ramy', 'duration': round(t, 3), 'hash': en.script_hash(beats_of(v)), 'scenes': scenes}
    json.dump(timing, open(os.path.join(OUT, vid + '.timing.json'), 'w'), separators=(',', ':'))
    man = json.load(open(MAN, encoding='utf-8')) if os.path.exists(MAN) else {}
    man[vid] = {'title': v['title'], 'duration': round(t, 1), 'hash': timing['hash'], 'bytes': os.path.getsize(ogg)}
    json.dump(dict(sorted(man.items())), open(MAN, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{vid}: {t / 60:.1f} min, {os.path.getsize(ogg) / 1e6:.1f} MB', flush=True)


if __name__ == '__main__':
    sys.exit(main())
