import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { chapterStarts, clamp01, easeInOut, locateAt, type FlatScene, type MgVideo, type VideoTiming } from '../../lib/mg';
import { SceneArt } from './Scenes';

/** The 16:9 motion-graphics stage: backdrop, current scene with transitions, and chapter chrome. */
export default function Stage({ rtl = false, video, flat, timing, t, chosen, onChoose }: { rtl?: boolean; video: MgVideo; flat: FlatScene[]; timing: VideoTiming; t: number; chosen?: Record<number, number>; onChoose?: (scene: number, option: number) => void }) {
  const loc = locateAt(flat, timing, t);
  const f = flat[loc.index];
  const starts = useMemo(() => chapterStarts(flat, timing), [flat, timing]);
  if (!f) return null;
  const out = clamp01((loc.t - (loc.dur - 0.45)) / 0.45); // exit transition
  const inn = clamp01(loc.t / 0.35);
  const isChapter = f.scene.kind === 'chapter' || f.scene.kind === 'opener';
  const chTitle = video.chapters[loc.chapter]?.title ?? '';
  return (
    <div className="absolute inset-0 overflow-hidden text-white @container" dir={rtl ? 'rtl' : undefined} lang={rtl ? 'ar' : undefined}>
      <Backdrop clock={t} />
      <div
        key={loc.index}
        className="absolute inset-0 flex px-[6cqw] pb-[6.5cqw] pt-[7cqw]"
        style={{ opacity: Math.min(inn, 1 - out), transform: `scale(${1 + clamp01(loc.t / Math.max(1, loc.dur)) * 0.025 + out * 0.04}) translateY(${out * -1.5}cqw)` }}
      >
        <FitBox>
          <SceneArt scene={f.scene} t={loc.t} dur={loc.dur} beat={loc.beat} beatStarts={loc.beatStarts} rtl={rtl} clock={t} chosen={chosen?.[loc.index] ?? null} onChoose={onChoose ? (o) => onChoose(loc.index, o) : undefined} />
        </FitBox>
      </div>
      {!isChapter && (
        <div className="absolute start-[3cqw] top-[2.4cqw] flex items-center gap-[1cqw] text-[1.6cqw] font-semibold" style={{ opacity: easeInOut(clamp01(loc.t / 0.6)) }}>
          <span className="rounded-full bg-gradient-to-r from-cyan-300 to-sky-500 px-[1.2cqw] py-[0.3cqw] font-black text-[#03102e]">{String(loc.chapter).padStart(2, '0')}</span>
          <span className="text-blue-100/90">{chTitle}</span>
        </div>
      )}
      <div className="absolute end-[3cqw] top-[2.4cqw] text-[1.5cqw] font-bold uppercase tracking-[0.2em] text-white/50">AI Mastery</div>
      {/* chapter progress segments */}
      <div className="absolute inset-x-[3cqw] bottom-[2.2cqw] flex gap-[0.6cqw]">
        {starts.map((st, i) => {
          const end = starts[i + 1] ?? timing.duration;
          const p = clamp01((t - st) / (end - st));
          return (
            <div key={i} className="h-[0.45cqw] overflow-hidden rounded-full bg-white/15" style={{ flex: end - st }}>
              <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-sky-400 rtl:bg-gradient-to-l" style={{ width: `${p * 100}%` }} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Aurora backdrop with a drifting grid and particles; driven by the clock so pausing freezes it. */
function Backdrop({ clock }: { clock: number }) {
  const dots = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ x: (i * 37.3) % 100, y: (i * 61.7 + 11) % 100, r: 0.12 + ((i * 7) % 5) * 0.05, s: 0.4 + ((i * 13) % 7) / 10 })), []);
  const a = clock * 0.05;
  return (
    <div className="absolute inset-0 bg-[#020718]">
      <div className="absolute -left-[20%] -top-[30%] h-[90%] w-[70%] rounded-full bg-[radial-gradient(closest-side,rgba(37,99,235,.55),transparent)]" style={{ transform: `translate(${Math.sin(a) * 8}%, ${Math.cos(a * 1.3) * 6}%)` }} />
      <div className="absolute -bottom-[35%] -right-[15%] h-[95%] w-[70%] rounded-full bg-[radial-gradient(closest-side,rgba(6,182,212,.35),transparent)]" style={{ transform: `translate(${Math.cos(a * 0.8) * 8}%, ${Math.sin(a) * 6}%)` }} />
      <div className="absolute left-[35%] top-[20%] h-[60%] w-[40%] rounded-full bg-[radial-gradient(closest-side,rgba(99,102,241,.22),transparent)]" style={{ transform: `translate(${Math.sin(a * 1.7) * 10}%, ${Math.cos(a * 0.9) * 8}%)` }} />
      <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <g stroke="#93c5fd" strokeOpacity={0.07} strokeWidth={0.15} transform={`translate(0 ${(clock * 0.8) % 10})`}>
          {Array.from({ length: 17 }, (_, i) => <line key={`v${i}`} x1={i * 10} y1={-10} x2={i * 10} y2={100} />)}
          {Array.from({ length: 11 }, (_, i) => <line key={`h${i}`} x1={0} y1={i * 10 - 10} x2={160} y2={i * 10 - 10} />)}
        </g>
        {dots.map((d, i) => (
          <circle key={i} cx={(d.x * 1.6 + Math.sin(clock * 0.2 * d.s + i) * 3) % 160} cy={(d.y * 0.9 - clock * d.s * 0.6 + 900) % 90} r={d.r} fill="#bae6fd" fillOpacity={0.5} />
        ))}
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_50%,transparent_55%,rgba(0,0,0,.55))]" />
    </div>
  );
}

/**
 * Shrinks a scene that would overflow its safe area (a long chat, many layers),
 * so nothing runs into the chapter bar or off the stage. Transforms don't change
 * layout, so measuring scroll size against client size is stable from frame to frame.
 */
function FitBox({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const k = Math.min(1, el.clientHeight / Math.max(1, el.scrollHeight), el.clientWidth / Math.max(1, el.scrollWidth));
    const next = k > 0.995 ? 1 : Math.max(0.6, k);
    if (Math.abs(next - fit) > 0.004) setFit(next);
  });
  return (
    <div ref={ref} className="flex h-full w-full origin-top" style={{ transform: fit < 1 ? `scale(${fit})` : undefined, transition: 'transform .35s ease-out' }}>
      {children}
    </div>
  );
}
