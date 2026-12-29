import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBackClose } from '../lib/useBackClose';
import { chapterStarts, flatten, fmtClock, locateAt, scriptHash, type MgVideo, type VideoTiming } from '../lib/mg';
import type { LessonLang } from '../lib/settings';
import { useStored } from '../lib/store';
import { audioUrl, loadVideo } from '../lib/videos';
import Stage from './mg/Stage';
import { useWatched } from './VideoLesson';

const LABELS: Record<LessonLang, { resume: string; pick: string; chapters: string; close: string; min: string }> = {
  en: { resume: 'Resume from', pick: 'Pick an answer, or tap to reveal it', chapters: 'Chapters', close: 'Close', min: 'min' },
  ar: { resume: 'كمّل من', pick: 'اختار إجابة، أو دوس عشان تشوفها', chapters: 'الأجزاء', close: 'قفل', min: 'دقيقة' },
};

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

/**
 * A narrated motion-graphics lesson. The recorded voice track is the clock: pictures change on the
 * words, chapters are jump points, and everything works offline because audio and timing ship with
 * the app.
 */
export default function MotionLesson({ id, lang = 'en', title, onWatched }: { id: string; lang?: LessonLang; title: string; onWatched?: () => void }) {
  const [data, setData] = useState<{ video: MgVideo; timing: VideoTiming } | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let live = true;
    loadVideo(id, lang).then((d) => { if (live) setData(d); }).catch((e: Error) => { if (live) setErr(e.message); });
    return () => {
      live = false;
    };
  }, [id, lang]);
  if (err) return <div className="mb-6 rounded-2xl bg-rose-50 p-4 text-sm text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">The video could not be loaded ({err}).</div>;
  if (!data) return <div className="mb-6 aspect-video w-full animate-pulse rounded-2xl bg-[#030a1f]" aria-label="Loading video" />;
  return <Player id={id} lang={lang} title={title} video={data.video} timing={data.timing} onWatched={onWatched} />;
}

function Player({ id, lang, title, video, timing, onWatched }: { id: string; lang: LessonLang; title: string; video: MgVideo; timing: VideoTiming; onWatched?: () => void }) {
  const flat = useMemo(() => flatten(video), [video]);
  const starts = useMemo(() => chapterStarts(flat, timing), [flat, timing]);
  const stale = useMemo(() => scriptHash(video) !== timing.hash, [video, timing]);
  const audio = useRef<HTMLAudioElement>(null);
  const rtl = lang === 'ar';
  const L = LABELS[lang];
  const posKey = rtl ? `${id}-ar` : id; // each language keeps its own place
  const [pos, setPos] = useStored<Record<string, number>>('video-pos', {});
  const [t, setT] = useState(() => Math.min(pos[posKey] ?? 0, Math.max(0, timing.duration - 3)));
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [cc, setCc] = useState(true);
  const [full, setFull] = useState(false);
  useBackClose(full, () => setFull(false));
  const [menu, setMenu] = useState(false);
  const shell = useRef<HTMLElement>(null);
  const [show, setShow] = useState(true);
  const idle = useRef<number | undefined>(undefined);
  const clickTimer = useRef<number | undefined>(undefined);
  const [watched, setWatched] = useWatched();
  const doneRef = useRef(false);
  const savedRef = useRef(0);
  const [chosen, setChosen] = useState<Record<number, number>>({});
  const chosenRef = useRef(chosen);
  chosenRef.current = chosen;
  const [waiting, setWaiting] = useState(false);

  const loc = locateAt(flat, timing, t);
  const scene = flat[loc.index]?.scene;
  const caption = scene?.say[loc.beat] ?? '';

  useEffect(() => {
    if (stale) console.warn(`Video ${id}: the voice track is older than the script; re-run scripts/tts/build-voice.py`);
  }, [stale, id]);

  // Start where the learner left off.
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const set = () => { a.currentTime = t; };
    if (a.readyState >= 1) set();
    else a.addEventListener('loadedmetadata', set, { once: true });
  }, []);

  // Clock: follow the audio while it plays.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      const a = audio.current;
      if (a) {
        const now = a.currentTime;
        const l = locateAt(flat, timing, now);
        const sc = flat[l.index]?.scene;
        const gate = timing.scenes[l.index]?.beats[1];
        if (sc?.kind === 'checkpoint' && gate !== undefined && chosenRef.current[l.index] === undefined && now >= gate - 0.12 && now < gate + 0.5) {
          a.pause();
          a.currentTime = gate - 0.12;
          setT(gate - 0.12);
          setWaiting(true);
          setPlaying(false);
          return;
        }
        setT(now);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, flat, timing]);

  useEffect(() => {
    if (audio.current) audio.current.playbackRate = rate;
  }, [rate]);

  // Remember the position every few seconds and on leave.
  useEffect(() => {
    if (Math.abs(t - savedRef.current) < 4) return;
    savedRef.current = t;
    setPos((p) => ({ ...p, [posKey]: t >= timing.duration - 2 ? 0 : Math.round(t) }));
  }, [t, posKey, timing.duration, setPos]);

  useEffect(() => {
    const a = audio.current;
    return () => {
      a?.pause();
    };
  }, []);

  // Watched: 90% of the lesson heard.
  useEffect(() => {
    if (doneRef.current || t < timing.duration * 0.9) return;
    doneRef.current = true;
    if (!watched[id]) setWatched((w) => ({ ...w, [id]: new Date().toISOString().slice(0, 10) }));
    onWatched?.();
  }, [t, timing.duration, id, watched, setWatched, onWatched]);

  // Full screen: use the browser's real full screen where it exists, so the video fills the display.
  useEffect(() => {
    if (!full) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const el = shell.current;
    if (el && el.requestFullscreen && !document.fullscreenElement) void el.requestFullscreen().catch(() => undefined);
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('fullscreenchange', onChange);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, [full]);

  // YouTube-style controls: they show when the pointer moves and fade after 2.5 s of stillness while playing.
  const wake = useCallback(() => {
    setShow(true);
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => setShow(false), 2500);
  }, []);
  useEffect(() => {
    if (!playing) {
      window.clearTimeout(idle.current);
      setShow(true);
    } else wake();
  }, [playing, wake]);
  useEffect(() => {
    return () => {
      window.clearTimeout(idle.current);
      window.clearTimeout(clickTimer.current);
    };
  }, []);
  const controlsOn = show || !playing || menu || waiting;

  const seek = useCallback((to: number) => {
    const c = Math.min(Math.max(0, to), timing.duration);
    if (audio.current) audio.current.currentTime = c;
    setT(c);
  }, [timing.duration]);

  const play = () => {
    const a = audio.current;
    if (!a) return;
    a.playbackRate = rate;
    void a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  };
  const choose = (scene: number, option: number) => {
    setChosen((c) => ({ ...c, [scene]: option }));
    chosenRef.current = { ...chosenRef.current, [scene]: option };
    setWaiting(false);
    play();
  };
  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (waiting) {
      // tapping the stage at a checkpoint means "show me the answer"
      choose(loc.index, -1);
      return;
    }
    if (playing) {
      a.pause();
      setPlaying(false);
      return;
    }
    if (t >= timing.duration - 0.2) seek(0);
    a.playbackRate = rate;
    void a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  };
  const goChapter = (d: number) => {
    const cur = loc.chapter;
    // "previous" restarts the chapter unless we are at its very start
    const target = d < 0 && t - starts[cur] > 3 ? cur : cur + d;
    seek(starts[Math.min(starts.length - 1, Math.max(0, target))]);
  };
  const ended = t >= timing.duration - 0.2;

  // Keyboard, as on YouTube: space or K play/pause, arrows ±5 s, J/L ±10 s, F full screen, C captions.
  const keys = useRef({ toggle, seek, t });
  keys.current = { toggle, seek, t };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && (el as HTMLInputElement).type !== 'range'))) return;
      const k = keys.current;
      const key = e.key.toLowerCase();
      if (key === ' ' || key === 'k') k.toggle();
      else if (key === 'arrowleft') k.seek(k.t - 5);
      else if (key === 'arrowright') k.seek(k.t + 5);
      else if (key === 'j') k.seek(k.t - 10);
      else if (key === 'l') k.seek(k.t + 10);
      else if (key === 'f') setFull((f) => !f);
      else if (key === 'c') setCc((c) => !c);
      else if (key === 'escape') setFull(false);
      else return;
      e.preventDefault();
      wake();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [wake]);

  // One click pauses or plays; a double click toggles full screen (the click waits 200 ms to tell them apart).
  const onStageClick = () => {
    window.clearTimeout(clickTimer.current);
    clickTimer.current = window.setTimeout(toggle, 200);
  };
  const onStageDouble = () => {
    window.clearTimeout(clickTimer.current);
    setFull((f) => !f);
  };

  const captionLine = cc && caption ? (
    <div className={full ? 'mx-auto max-w-[min(92%,60rem)] rounded-lg bg-black/70 px-4 py-2 text-center text-base leading-snug text-white sm:text-xl' : 'flex min-h-[3.4rem] items-center justify-center bg-[#020718] px-4 py-2 text-center text-[13px] leading-snug text-white sm:text-[15px]'} aria-live="off" dir={rtl ? 'rtl' : undefined} lang={lang}>{caption}</div>
  ) : null;
  const controlBar = (
        <div className={full ? 'bg-gradient-to-t from-black/90 via-black/60 to-transparent px-3 pb-2 pt-8 text-white sm:px-6' : 'bg-[#061033] px-3 pb-2 pt-1.5 text-white'} onClick={(e) => e.stopPropagation()} role="presentation">
      <div className="relative">
        <input type="range" aria-label="Seek" min={0} max={timing.duration} step={0.1} value={t} onChange={(e) => seek(Number(e.target.value))} className="video-seek w-full" style={{ ['--p' as string]: `${(t / timing.duration) * 100}%` }} />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-0">
          {starts.slice(1).map((st) => <span key={st} className="absolute h-2.5 w-0.5 -translate-y-1/2 bg-white/60" style={{ left: `${(st / timing.duration) * 100}%` }} />)}
        </div>
      </div>
      <div className="mt-1 flex items-center gap-1 text-xs">
        <CtlBtn label="Previous chapter" onClick={() => goChapter(-1)} d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
        <CtlBtn label={playing ? 'Pause' : ended ? 'Replay' : 'Play'} onClick={toggle} d={playing ? 'M6 5h4v14H6zm8 0h4v14h-4z' : 'M8 5v14l11-7z'} big />
        <CtlBtn label="Next chapter" onClick={() => goChapter(1)} d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" />
        <span className="ml-1 shrink-0 tabular-nums text-blue-100">{fmtClock(t)}<span className="hidden sm:inline"> / {fmtClock(timing.duration)}</span></span>
        <button className="min-h-9 min-w-0 flex-1 truncate rounded-lg px-2 text-left text-blue-200 hover:bg-white/10" onClick={() => setMenu(!menu)} aria-label="Chapters" aria-expanded={menu}>
          <span className="font-semibold text-white">Ch {loc.chapter + 1}/{video.chapters.length}</span><span className="hidden sm:inline"> · <bdi>{video.chapters[loc.chapter]?.title}</bdi></span> ▾
        </button>
        <button className="min-h-9 shrink-0 rounded-lg px-1.5 font-semibold hover:bg-white/10" aria-label="Playback speed" onClick={() => setRate(SPEEDS[(SPEEDS.indexOf(rate) + 1) % SPEEDS.length])}>{rate}×</button>
        <button className={`min-h-9 shrink-0 rounded-lg px-1.5 font-bold hover:bg-white/10 ${cc ? 'text-white' : 'text-white/40'}`} aria-pressed={cc} aria-label="Captions" onClick={() => setCc(!cc)}>CC</button>
        <CtlBtn label={full ? 'Exit full screen' : 'Full screen'} onClick={() => setFull(!full)} d={full ? 'M9 4v5H4v2h7V4zm6 0v7h7V9h-5V4zM4 13v2h5v5h2v-7zm9 0v7h2v-5h5v-2z' : 'M4 4h7v2H6v5H4zm9 0h7v7h-2V6h-5zM4 13h2v5h5v2H4zm14 0h2v7h-7v-2h5z'} />
      </div>
      <div className="mt-0.5 flex justify-between text-[11px] text-blue-200/70">
        <span>{watched[id] ? <span className="text-emerald-300">✓ Watched {watched[id]}</span> : `${Math.round(timing.duration / 60)} min · ${video.chapters.length - 1} chapters · works offline`}</span>
        <span>{rtl ? 'Voice: Ramy, VoiceTut (AI)' : 'Voice: Kokoro (AI)'}</span>
      </div>
    </div>
  );
  const stageEl = (
        <div className={`relative aspect-video w-full select-none ${controlsOn ? 'cursor-pointer' : 'cursor-none'}`} onClick={onStageClick} onDoubleClick={onStageDouble} role="presentation">
      <Stage rtl={rtl} video={video} flat={flat} timing={timing} t={t} chosen={chosen} onChoose={choose} />
      {!playing && !waiting && (
        <div className="absolute inset-0 grid place-items-center bg-black/30">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-white/90 text-brand-700 shadow-2xl sm:h-20 sm:w-20">
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor" aria-hidden>{ended ? <path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" /> : <path d="M8 5v14l11-7z" />}</svg>
          </span>
          {t > 1 && !ended && <span className="absolute bottom-[12%] rounded-full bg-black/60 px-3 py-1 text-xs text-white" dir={rtl ? 'rtl' : undefined}>{L.resume} {fmtClock(t)}</span>}
        </div>
      )}
      {waiting && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[9%] flex justify-center">
          <span className="pointer-events-auto rounded-full bg-black/70 px-3 py-1.5 text-xs text-white ring-1 ring-white/20 sm:text-sm" dir={rtl ? 'rtl' : undefined}>{L.pick}</span>
        </div>
      )}
      {menu && (
        <div className="absolute inset-0 overflow-y-auto bg-[#020718]/95 p-4 text-white sm:p-6" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Chapters" dir={rtl ? 'rtl' : undefined}>
          <div className="mb-3 flex items-center justify-between">
            <div className="text-sm font-bold uppercase tracking-widest text-cyan-300">{L.chapters}</div>
            <button className="min-h-9 rounded-lg px-3 text-sm hover:bg-white/10" onClick={() => setMenu(false)}>{L.close}</button>
          </div>
          <ol className="grid gap-2 sm:grid-cols-2">
            {video.chapters.map((c, i) => {
              const end = starts[i + 1] ?? timing.duration;
              const on = i === loc.chapter;
              return (
                <li key={i}>
                  <button className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-start ring-1 ${on ? 'bg-sky-500/25 ring-cyan-300/60' : 'bg-white/5 ring-white/10 hover:bg-white/10'}`} onClick={() => { seek(starts[i]); setMenu(false); }}>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-cyan-300 to-sky-500 text-xs font-black text-[#03102e]">{String(i).padStart(2, '0')}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{c.title}</span><span className="text-xs text-blue-200/80">{fmtClock(starts[i])} · {Math.max(1, Math.round((end - starts[i]) / 60))} {L.min}</span></span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );

  return (
    <section
      ref={shell}
      aria-label={`Video lesson: ${title}`}
      className={full ? 'fixed inset-0 z-[60] bg-black' : 'mb-6'}
      onMouseMove={wake}
      onTouchStart={wake}
    >
      <audio
        ref={audio}
        src={audioUrl(id, lang)}
        preload="metadata"
        onEnded={() => { setPlaying(false); setT(timing.duration); }}
        onPause={() => setPlaying(false)}
      />
      {full ? (
        <div className="relative flex h-full w-full items-center justify-center">
          <div className="w-full max-w-[calc(100vh*16/9)] max-w-[calc(100dvh*16/9)]">{stageEl}</div>
          <div className={`absolute inset-x-0 bottom-0 transition-opacity duration-300 ${controlsOn ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
            {controlBar}
          </div>
          {captionLine && <div className={`pointer-events-none absolute inset-x-0 transition-[bottom] duration-300 ${controlsOn ? 'bottom-32' : 'bottom-8'}`}>{captionLine}</div>}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-[#020718] shadow-[0_24px_50px_-28px_rgba(16,53,184,.9)] ring-1 ring-white/10">
          {stageEl}
          {captionLine}
          {controlBar}
        </div>
      )}
    </section>
  );
}

function CtlBtn({ label, onClick, d, big }: { label: string; onClick: () => void; d: string; big?: boolean }) {
  return (
    <button aria-label={label} title={label} onClick={onClick} className={`grid shrink-0 place-items-center rounded-lg hover:bg-white/10 ${big ? 'h-10 w-10 bg-white/10' : 'h-9 w-9'}`}>
      <svg viewBox="0 0 24 24" className={big ? 'h-5 w-5' : 'h-4 w-4'} fill="currentColor" aria-hidden><path d={d} /></svg>
    </button>
  );
}
