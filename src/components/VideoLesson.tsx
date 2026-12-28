import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBackClose } from '../lib/useBackClose';
import { LESSONS } from '../content/lessons';
import { fmtTime, locate, reveal, timeline, type Scene } from '../lib/lesson';
import { useSettings } from '../lib/settings';
import { speak, speechAvailable, stopSpeech } from '../lib/speech';
import { useStored } from '../lib/store';

const SPEEDS = [0.75, 1, 1.25, 1.5];
const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const fade = (v: number) => ({ opacity: v, transform: `translateY(${(1 - ease(v)) * 14}px)` });

/** Split narration into sentences and pick the one being said at `local` (0..1), weighted by length. */
function captionAt(say: string, local: number): string {
  const parts = say.match(/[^.!?]+[.!?]+["”’)]*\s*/g) ?? [say];
  const total = parts.reduce((a, p) => a + p.length, 0);
  let acc = 0;
  for (const p of parts) {
    acc += p.length;
    if (local * total <= acc) return p.trim();
  }
  return parts[parts.length - 1].trim();
}

export const useWatched = () => useStored<Record<string, string>>('lessons-watched', {});

/** An animated, narrated lesson drawn in the app: works offline, seekable, with captions. */
export default function VideoLesson({ id, title, onWatched }: { id: string; title: string; onWatched?: () => void }) {
  const lesson = LESSONS[id];
  const tl = useMemo(() => timeline(lesson?.scenes ?? []), [lesson]);
  const [s, setS] = useSettings();
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [cc, setCc] = useState(true);
  const [full, setFull] = useState(false);
  useBackClose(full, () => setFull(false));
  const [watched, setWatched] = useWatched();
  const voice = s.narration && speechAvailable();
  const tRef = useRef(0);
  const holdRef = useRef<number | null>(null); // scene index whose narration is still being spoken
  const spokenRef = useRef(-1);
  const doneRef = useRef(false);

  const { index, local } = locate(tl, t);
  const scene = lesson?.scenes[index];

  const seek = useCallback((to: number) => {
    const c = Math.min(Math.max(0, to), tl.total);
    tRef.current = c;
    spokenRef.current = -1;
    holdRef.current = null;
    void stopSpeech();
    setT(c);
  }, [tl.total]);

  // Clock: advances while playing; holds at a scene's end while its narration is still being spoken.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      let next = tRef.current + dt * rate;
      const cur = locate(tl, tRef.current).index;
      const end = tl.starts[cur] + tl.durations[cur];
      if (holdRef.current === cur && next >= end - 0.05) next = end - 0.05;
      if (next >= tl.total) {
        tRef.current = tl.total;
        setT(tl.total);
        setPlaying(false);
        return;
      }
      tRef.current = next;
      setT(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, rate, tl]);

  // Narration: speak each scene once when it starts playing. Resuming with the voice on restarts the
  // current scene, so words and pictures stay in step.
  useEffect(() => {
    if (!playing || !voice || !scene || spokenRef.current === index) return;
    if (spokenRef.current === -1 && tRef.current - tl.starts[index] > 0.3) {
      tRef.current = tl.starts[index];
      setT(tl.starts[index]);
    }
    spokenRef.current = index;
    holdRef.current = index;
    void speak(scene.say, rate).then(() => {
      if (holdRef.current === index) holdRef.current = null;
    });
  }, [playing, voice, scene, index, rate, tl]);

  // Pause stops the voice and keeps the frame on screen.
  useEffect(() => {
    if (playing) return;
    holdRef.current = null;
    if (spokenRef.current !== -1) {
      spokenRef.current = -1;
      void stopSpeech();
    }
  }, [playing]);

  useEffect(() => {
    return () => {
      void stopSpeech();
    };
  }, []);

  // Watched: 90% of the lesson seen.
  useEffect(() => {
    if (doneRef.current || t < tl.total * 0.9 || !tl.total) return;
    doneRef.current = true;
    if (!watched[id]) setWatched((w) => ({ ...w, [id]: new Date().toISOString().slice(0, 10) }));
    onWatched?.();
  }, [t, tl.total, id, watched, setWatched, onWatched]);

  useEffect(() => {
    if (!full) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFull(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [full]);

  if (!lesson || !scene) return null;
  const ended = t >= tl.total;
  const toggle = () => {
    if (ended) seek(0);
    setPlaying((p) => !p || ended);
  };
  const go = (d: number) => seek(tl.starts[Math.min(lesson.scenes.length - 1, Math.max(0, index + d))]);

  return (
    <section aria-label={`Video lesson: ${title}`} className={full ? 'fixed inset-0 z-[60] flex flex-col justify-center bg-black p-2 sm:p-6' : 'mb-6'}>
      <div className={`overflow-hidden rounded-2xl bg-[#030a1f] shadow-[0_24px_50px_-28px_rgba(16,53,184,.9)] ring-1 ring-white/10 ${full ? 'mx-auto w-full max-w-[min(100%,calc((100vh-6rem)*16/9))]' : ''}`}>
        <div className="relative aspect-video w-full cursor-pointer select-none overflow-hidden text-white @container" onClick={toggle} role="presentation">
          <Backdrop t={t} />
          <div className="absolute inset-0 flex flex-col px-[6cqw] pb-[4cqw] pt-[5cqw]" key={index}>
            <SceneView scene={scene} local={local} />
          </div>
          <div className="absolute left-[3cqw] top-[2.5cqw] rounded-full bg-white/10 px-[1.6cqw] py-[0.5cqw] text-[1.9cqw] font-semibold tracking-wide text-sky-200 ring-1 ring-white/15">▶ {index + 1}/{lesson.scenes.length}</div>
          {!playing && (
            <div className="absolute inset-0 grid place-items-center bg-black/25">
              <span className="grid h-[14cqw] w-[14cqw] place-items-center rounded-full bg-white/90 text-brand-700 shadow-2xl">
                <svg viewBox="0 0 24 24" className="h-[6cqw] w-[6cqw]" fill="currentColor" aria-hidden>{ended ? <path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" /> : <path d="M8 5v14l11-7z" />}</svg>
              </span>
            </div>
          )}
        </div>

        {cc && (
          <div className="flex min-h-[3.25rem] items-center justify-center bg-[#030a1f] px-4 py-2 text-center text-[13px] leading-snug text-white sm:text-sm" aria-live="off">
            {captionAt(scene.say, local)}
          </div>
        )}
        {/* Controls */}
        <div className="bg-[#061033] px-3 pb-2 pt-1.5 text-white">
          <div className="relative">
            <input type="range" aria-label="Seek" min={0} max={tl.total} step={0.1} value={t} onChange={(e) => seek(Number(e.target.value))} className="video-seek w-full" style={{ ['--p' as string]: `${(t / tl.total) * 100}%` }} />
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-0">
              {tl.starts.slice(1).map((st) => <span key={st} className="absolute h-2 w-0.5 -translate-y-1/2 bg-white/50" style={{ left: `${(st / tl.total) * 100}%` }} />)}
            </div>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1 text-xs">
            <CtlBtn label="Previous scene" onClick={() => go(-1)} d="M6 6h2v12H6zm3.5 6 8.5 6V6z" className="hidden sm:grid" />
            <CtlBtn label={playing ? 'Pause' : ended ? 'Replay' : 'Play'} onClick={toggle} d={playing ? 'M6 5h4v14H6zm8 0h4v14h-4z' : 'M8 5v14l11-7z'} big />
            <CtlBtn label="Next scene" onClick={() => go(1)} d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" className="hidden sm:grid" />
            <span className="ml-1 tabular-nums text-blue-100">{fmtTime(t)} / {fmtTime(tl.total)}</span>
            <span className="min-w-0 flex-1 truncate px-2 text-blue-200/80"><span className="hidden sm:inline">{scene.title}</span></span>
            <button className="min-h-9 rounded-lg px-1.5 font-semibold hover:bg-white/10" aria-label="Playback speed" onClick={() => setRate(SPEEDS[(SPEEDS.indexOf(rate) + 1) % SPEEDS.length])}>{rate}×</button>
            <button className={`min-h-9 rounded-lg px-2 font-bold hover:bg-white/10 ${cc ? 'text-white' : 'text-white/40'}`} aria-pressed={cc} aria-label="Captions" onClick={() => setCc(!cc)}>CC</button>
            {speechAvailable() && (
              <button className={`grid min-h-9 min-w-9 place-items-center rounded-lg hover:bg-white/10 ${s.narration ? 'text-white' : 'text-white/40'}`} aria-pressed={s.narration} aria-label="Narration" title="Narration (device voice)" onClick={() => { if (s.narration) void stopSpeech(); setS({ narration: !s.narration }); }}>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden><path d={s.narration ? 'M4 9v6h4l5 4V5L8 9zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z' : 'M4 9v6h4l5 4V5L8 9zm11.6 3 2.4-2.4-1.1-1.1-2.4 2.4-2.4-2.4-1.1 1.1 2.4 2.4-2.4 2.4 1.1 1.1 2.4-2.4 2.4 2.4 1.1-1.1z'} /></svg>
              </button>
            )}
            <CtlBtn label={full ? 'Exit full screen' : 'Full screen'} onClick={() => setFull(!full)} d={full ? 'M9 4v5H4v2h7V4zm6 0v7h7V9h-5V4zM4 13v2h5v5h2v-7zm9 0v7h2v-5h5v-2z' : 'M4 4h7v2H6v5H4zm9 0h7v7h-2V6h-5zM4 13h2v5h5v2H4zm14 0h2v7h-7v-2h5z'} />
          </div>
          {watched[id] && <div className="mt-0.5 text-[11px] text-emerald-300">✓ Watched {watched[id]}</div>}
        </div>
      </div>
    </section>
  );
}

function CtlBtn({ label, onClick, d, big, className = 'grid' }: { label: string; onClick: () => void; d: string; big?: boolean; className?: string }) {
  return (
    <button aria-label={label} title={label} onClick={onClick} className={`${className} place-items-center rounded-lg hover:bg-white/10 ${big ? 'h-10 w-10 bg-white/10' : 'h-9 w-9'}`}>
      <svg viewBox="0 0 24 24" className={big ? 'h-5 w-5' : 'h-4 w-4'} fill="currentColor" aria-hidden><path d={d} /></svg>
    </button>
  );
}

/** Slow drifting neural backdrop, driven by the lesson clock so pausing freezes it. */
function Backdrop({ t }: { t: number }) {
  const nodes = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ x: (i * 37) % 100, y: (i * 53 + 17) % 100, r: 0.25 + ((i * 7) % 5) / 10 })), []);
  return (
    <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_0%_100%,#000208_0%,#06123d_40%,#0e2f9e_80%,#1f6fff_100%)]">
      <svg viewBox="0 0 100 56" preserveAspectRatio="none" className="absolute inset-0 h-full w-full opacity-25" aria-hidden>
        {nodes.map((n, i) => {
          const x = n.x + Math.sin(t * 0.3 + i) * 2;
          const y = (n.y * 0.56) + Math.cos(t * 0.25 + i * 1.3) * 1.5;
          const m = nodes[(i + 3) % nodes.length];
          const mx = m.x + Math.sin(t * 0.3 + i + 3) * 2;
          const my = m.y * 0.56 + Math.cos(t * 0.25 + (i + 3) * 1.3) * 1.5;
          return (
            <g key={i}>
              <line x1={x} y1={y} x2={mx} y2={my} stroke="#7dd3fc" strokeWidth={0.08} />
              <circle cx={x} cy={y} r={n.r} fill="#a5f3fc" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function SceneView({ scene, local }: { scene: Scene; local: number }) {
  const head = (
    <h3 style={fade(reveal(local, 0, 1, 0))} className="text-[4cqw] font-extrabold leading-tight tracking-tight">{scene.title}</h3>
  );
  switch (scene.kind) {
    case 'title':
      return (
        <div className="m-auto text-center">
          <div style={fade(reveal(local, 0, 2, 0.15))} className="mb-[1.5cqw] text-[2.2cqw] font-semibold uppercase tracking-[0.2em] text-sky-300">{scene.sub}</div>
          <h3 style={{ ...fade(reveal(local, 1, 2, 0.15)), letterSpacing: `${(1 - ease(local * 3)) * 0.05}em` }} className="bg-gradient-to-r from-white via-sky-100 to-cyan-200 bg-clip-text text-[6.4cqw] font-extrabold leading-tight text-transparent">{scene.title}</h3>
          <div className="mx-auto mt-[2cqw] h-[0.5cqw] rounded-full bg-gradient-to-r from-sky-400 to-cyan-300" style={{ width: `${ease(local * 2) * 30}cqw` }} />
        </div>
      );
    case 'list':
    case 'takeaway': {
      const items = scene.kind === 'list' ? scene.items : scene.points;
      return (
        <>
          {head}
          <ul className="mt-[2.5cqw] space-y-[1.4cqw]">
            {items.map((it, i) => {
              const v = reveal(local, i + 1, items.length + 1);
              return (
                <li key={it} style={fade(v)} className="flex items-center gap-[1.6cqw] text-[2.9cqw] leading-snug">
                  <span className={`grid h-[3.6cqw] w-[3.6cqw] shrink-0 place-items-center rounded-full text-[2cqw] font-extrabold ${scene.kind === 'takeaway' ? 'bg-gradient-to-br from-sky-300 to-cyan-400 text-[#040b1f]' : 'bg-white/15 text-cyan-200 ring-1 ring-cyan-300/40'}`}>{scene.kind === 'takeaway' ? i + 1 : '✓'}</span>
                  <span>{it}</span>
                </li>
              );
            })}
          </ul>
        </>
      );
    }
    case 'compare': {
      const col = (side: 'left' | 'right', base: number) => {
        const c = scene[side];
        return (
          <div className={`rounded-[1.6cqw] p-[2cqw] ring-1 ${side === 'left' ? 'bg-white/[.06] ring-white/15' : 'bg-gradient-to-br from-brand-600/50 to-cyan-500/30 ring-cyan-300/40'}`} style={fade(reveal(local, base, 3, 0.3))}>
            <div className={`mb-[1.2cqw] text-[2.4cqw] font-bold uppercase tracking-wider ${side === 'left' ? 'text-slate-300' : 'text-cyan-200'}`}>{c.h}</div>
            <ul className="space-y-[0.9cqw]">
              {c.items.map((it, i) => (
                <li key={it} style={fade(reveal(local, base * 4 + i + 1, 14))} className="flex gap-[1cqw] text-[2.5cqw] leading-snug">
                  <span className={side === 'left' ? 'text-slate-400' : 'text-cyan-300'}>{side === 'left' ? '–' : '+'}</span>{it}
                </li>
              ))}
            </ul>
          </div>
        );
      };
      return (
        <>
          {head}
          <div className="mt-[2.5cqw] grid flex-1 grid-cols-2 gap-[2.5cqw]">{col('left', 1)}{col('right', 2)}</div>
        </>
      );
    }
    case 'stat':
      return (
        <div className="m-auto text-center">
          <div style={fade(reveal(local, 0, 3, 0.3))} className="text-[3cqw] font-semibold text-sky-200">{scene.title}</div>
          <div style={{ opacity: reveal(local, 1, 3, 0.3), transform: `scale(${0.7 + ease(reveal(local, 1, 3, 0.3)) * 0.3})`, textShadow: '0 0 4cqw rgba(56,189,248,.6)' }} className="my-[1.5cqw] text-[8cqw] font-extrabold leading-none">{scene.value}</div>
          <div style={fade(reveal(local, 2, 3, 0.3))} className="mx-auto max-w-[70cqw] text-[2.6cqw] text-blue-100">{scene.caption}</div>
        </div>
      );
    case 'stack': {
      const n = scene.layers.length;
      return (
        <>
          {head}
          <div className="mt-[1.5cqw] flex flex-1 flex-col justify-end gap-[0.7cqw]">
            {scene.layers.map((l, i) => {
              const v = reveal(local, n - i, n + 1); // bottom layer first
              const w = 62 + (i / Math.max(1, n - 1)) * 30;
              return (
                <div key={l} style={{ opacity: v, transform: `translateY(${(1 - ease(v)) * -20}px)`, width: `${w}%` }} className="mx-auto rounded-[1.2cqw] bg-gradient-to-r from-brand-600/80 to-sky-500/60 px-[2cqw] py-[0.8cqw] text-center text-[2.3cqw] font-semibold ring-1 ring-sky-300/40">
                  {l}
                </div>
              );
            })}
          </div>
        </>
      );
    }
    case 'flow':
      return <Flow title={head} steps={scene.steps} loop={!!scene.loop} local={local} />;
  }
}

function Flow({ title, steps, loop, local }: { title: React.ReactNode; steps: string[]; loop: boolean; local: number }) {
  const n = steps.length;
  // Positions in a 100 x 50 box: a row (two rows when long) or a ring for loops.
  const pos = steps.map((_, i) => {
    if (loop) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      return { x: 50 + Math.cos(a) * 34, y: 25 + Math.sin(a) * 18 };
    }
    if (n <= 4) return { x: ((i + 0.5) / n) * 100, y: 25 };
    const per = Math.ceil(n / 2);
    if (i < per) return { x: ((i + 0.5) / per) * 100, y: 12 };
    return { x: ((per - 1 - (i - per) + 0.5) / per) * 100, y: 38 }; // second row runs back (snake)
  });
  const travel = Math.max(0, (local - 0.55) / 0.45);
  const seg = loop ? (travel * n * 2) % n : Math.min(n - 1, travel * (n - 1));
  const a = Math.floor(seg), b = loop ? (a + 1) % n : Math.min(n - 1, a + 1), f = seg - a;
  const dot = { x: pos[a].x + (pos[b].x - pos[a].x) * f, y: pos[a].y + (pos[b].y - pos[a].y) * f };
  return (
    <>
      {title}
      <div className="relative mt-[1.5cqw] flex-1">
        <svg viewBox="0 0 100 50" className="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="none" aria-hidden>
          {pos.map((p, i) => {
            if (!loop && i === n - 1) return null;
            const q = pos[(i + 1) % n];
            const v = reveal(local, i + 1, n);
            return <line key={i} x1={p.x} y1={p.y} x2={p.x + (q.x - p.x) * v} y2={p.y + (q.y - p.y) * v} stroke="#7dd3fc" strokeOpacity={0.7} strokeWidth={0.5} strokeDasharray="1.2 1" vectorEffect="non-scaling-stroke" />;
          })}
          {travel > 0 && <circle cx={dot.x} cy={dot.y} r={1.4} fill="#67e8f9" style={{ filter: 'drop-shadow(0 0 1.5px #22d3ee)' }} />}
        </svg>
        {steps.map((st, i) => {
          const v = reveal(local, i, n);
          const active = travel > 0 && Math.round(seg) % n === i;
          return (
            <div key={st} style={{ left: `${pos[i].x}%`, top: `${(pos[i].y / 50) * 100}%`, width: `${loop ? 20 : n <= 4 ? 19 : 22}cqw`, opacity: v, transform: `translate(-50%,-50%) scale(${(0.8 + ease(v) * 0.2) * (active ? 1.08 : 1)})` }} className={`absolute rounded-[1.2cqw] px-[1.2cqw] py-[1cqw] text-center text-[2.1cqw] font-semibold leading-tight ring-1 transition-shadow ${active ? 'bg-gradient-to-br from-sky-400 to-cyan-300 text-[#04102e] shadow-[0_0_3cqw_rgba(34,211,238,.6)] ring-white' : 'bg-[#0b2a7a]/90 ring-sky-300/40'}`}>
              {st}
            </div>
          );
        })}
      </div>
    </>
  );
}
