import katex from 'katex';
import { shuffleSeeded } from '../../lib/lessons';
import 'katex/dist/katex.min.css';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  clamp01, easeBack, easeInOut, easeOut, enter, revealBeat, revealTime, roughTokens, softmaxT,
  type Item, type MgScene,
} from '../../lib/mg';
import Art from './Art';
import Icon from './Icon';

/**
 * Motion-graphics scenes. Every frame is a pure function of the scene clock, so seeking, pausing and
 * frame-by-frame rendering are exact. Sizes use container units (cqw) so the stage scales to any width.
 */
export interface SceneProps { scene: MgScene; t: number; dur: number; beat: number; beatStarts: number[]; rtl?: boolean; clock: number; chosen?: number | null; onChoose?: (i: number) => void }

/** Words that enter one by one. Runs of Latin words stay together, or a right-to-left row would reverse them. */
export function splitWords(text: string, rtl?: boolean): string[] {
  const words = text.split(' ');
  if (!rtl) return words;
  const latin = (w: string) => /[A-Za-z0-9]/.test(w) && !/[\u0620-\u064A]/.test(w);
  return words.reduce<string[]>((out, w) => {
    const last = out[out.length - 1];
    if (last && latin(last) && latin(w)) out[out.length - 1] = `${last} ${w}`;
    else out.push(w);
    return out;
  }, []);
}

const rise = (v: number, d = 3): React.CSSProperties => ({
  opacity: clamp01(v * 1.4),
  transform: `translateY(${(1 - easeBack(v)) * d}cqw)`,
});
const pop = (v: number): React.CSSProperties => ({
  opacity: clamp01(v * 1.6),
  transform: `scale(${0.6 + easeBack(v) * 0.4})`,
});

/** Heading with a mask reveal and an accent bar that grows under it. */
function Heading({ text, t, at = 0, center }: { text: string; t: number; at?: number; center?: boolean }) {
  const v = enter(t, at, 0.7);
  return (
    <div className={center ? 'text-center' : ''}>
      <h3 className="overflow-hidden pb-[0.4cqw] text-[3.7cqw] font-extrabold leading-tight tracking-tight">
        <span className="inline-block" style={{ transform: `translateY(${(1 - easeOut(v)) * 110}%)` }}>{text}</span>
      </h3>
      <div className={`mt-[0.6cqw] h-[0.35cqw] rounded-full bg-gradient-to-r from-cyan-300 via-sky-400 to-blue-500 ${center ? 'mx-auto' : ''}`} style={{ width: `${easeInOut(enter(t, at + 0.25, 0.8)) * 14}cqw` }} />
    </div>
  );
}

function Badge({ icon, active, v, size = 5 }: { icon?: Item['icon']; active?: boolean; v: number; size?: number }) {
  if (!icon) return null;
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-[1.2cqw] ring-1 ${active ? 'bg-gradient-to-br from-cyan-300 to-sky-500 text-[#03102e] ring-white/80 shadow-[0_0_3cqw_rgba(34,211,238,.55)]' : 'bg-white/10 text-cyan-200 ring-cyan-200/30'}`}
      style={{ width: `${size}cqw`, height: `${size}cqw`, transform: `rotate(${(1 - easeOut(v)) * -90}deg) scale(${0.5 + easeBack(v) * 0.5})` }}
    >
      <Icon name={icon} className="h-[55%] w-[55%]" />
    </span>
  );
}

/** Index of the newest revealed element (the one being talked about). */
function activeIndex(n: number, beat: number, beats: number, lead = 0, at?: number[]): number {
  let a = -1;
  for (let i = 0; i < n; i++) if (revealBeat(i, n, beats, lead, at) <= beat) a = i;
  return a;
}

export function SceneArt(p: SceneProps) {
  const s = p.scene;
  switch (s.kind) {
    case 'opener': return <Opener {...p} s={s} />;
    case 'chapter': return <ChapterCard {...p} s={s} />;
    case 'words': return <Words {...p} s={s} />;
    case 'bullets': return <Bullets {...p} s={s} />;
    case 'cards': return <Cards {...p} s={s} />;
    case 'flow': case 'cycle': return <Flow {...p} s={s} />;
    case 'compare': return <Compare {...p} s={s} />;
    case 'stat': return <Stat {...p} s={s} />;
    case 'chat': return <Chat {...p} s={s} />;
    case 'tokens': return <Tokens {...p} s={s} />;
    case 'code': return <Code {...p} s={s} />;
    case 'bars': return <Bars {...p} s={s} />;
    case 'stack': return <Stack {...p} s={s} />;
    case 'equation': return <Equation {...p} s={s} />;
    case 'dist': return <Dist {...p} s={s} />;
    case 'callout': return <Callout {...p} s={s} />;
    case 'takeaway': return <Takeaway {...p} s={s} />;
    case 'sketch': return <Sketch {...p} s={s} />;
    case 'checkpoint': return <Checkpoint {...p} s={s} />;
  }
}

type K<T extends MgScene['kind']> = SceneProps & { s: Extract<MgScene, { kind: T }> };

function Opener({ s, t, beatStarts, rtl, clock }: K<'opener'>) {
  const words = splitWords(s.title, rtl);
  return (
    <div className="relative m-auto flex w-full flex-col items-center text-center">
      <Orbits clock={clock} v={enter(t, 0, 1.2)} />
      <div style={rise(enter(t, 0.1, 0.6))} className="relative mb-[1.6cqw] rounded-full bg-white/10 px-[2cqw] py-[0.6cqw] text-[1.8cqw] font-semibold uppercase tracking-[0.25em] text-cyan-200 ring-1 ring-cyan-200/30">{s.module}</div>
      <h2 className="relative flex flex-wrap justify-center gap-x-[1.6cqw] text-[6.6cqw] font-black leading-[1.05] tracking-tight">
        {words.map((w, i) => (
          <span key={i} className="overflow-hidden pb-[0.5cqw]">
            <span className="inline-block bg-gradient-to-b from-white to-sky-200 bg-clip-text text-transparent" style={{ transform: `translateY(${(1 - easeBack(enter(t, 0.35 + i * 0.12, 0.7))) * 110}%)` }}>{w}</span>
          </span>
        ))}
      </h2>
      <div style={rise(enter(t, beatStarts[1] ?? 1.5, 0.7))} className="relative mt-[1.6cqw] text-[2.5cqw] text-blue-100/90">{s.sub}</div>
      <PromptLine t={t} at={beatStarts[1] ?? 2} clock={clock} />
    </div>
  );
}

/** "prompt → model → reply" chip line with a travelling pulse. */
function PromptLine({ t, at, clock }: { t: number; at: number; clock: number }) {
  const v = enter(t, at, 0.8);
  const steps = ['Text in', 'Model', 'Text out'];
  const x = (clock * 0.45) % 1;
  return (
    <div dir="ltr" className="relative mt-[3cqw] flex items-center gap-[1.4cqw]" style={{ opacity: v }}>
      {steps.map((st, i) => (
        <div key={st} className="flex items-center gap-[1.4cqw]">
          <span style={pop(enter(t, at + i * 0.25, 0.6))} className={`rounded-[1cqw] px-[1.8cqw] py-[0.8cqw] text-[1.9cqw] font-bold ring-1 ${i === 1 ? 'bg-gradient-to-br from-sky-400 to-blue-600 ring-white/60' : 'bg-white/10 ring-white/20'}`}>{st}</span>
          {i < 2 && (
            <span className="relative block h-[0.3cqw] w-[7cqw] overflow-hidden rounded-full bg-white/15">
              <span className="absolute inset-y-0 w-[2cqw] rounded-full bg-cyan-300 shadow-[0_0_1.5cqw_#22d3ee]" style={{ left: `${(x * 9) - 2}cqw` }} />
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function Orbits({ clock, v }: { clock: number; v: number }) {
  return (
    <svg viewBox="-50 -50 100 100" className="pointer-events-none absolute left-1/2 top-1/2 h-[46cqw] w-[46cqw] -translate-x-1/2 -translate-y-1/2" style={{ opacity: 0.55 * v }} aria-hidden>
      {[46, 36, 26].map((r, i) => (
        <g key={r} transform={`rotate(${clock * (i % 2 ? -14 : 10) + i * 40})`}>
          <circle r={r} fill="none" stroke="#7dd3fc" strokeOpacity={0.25} strokeWidth={0.25} strokeDasharray={i === 1 ? '1 2' : undefined} />
          <circle cx={r} r={1.1} fill="#67e8f9" />
          <circle cx={-r * 0.7} cy={r * 0.71} r={0.7} fill="#93c5fd" />
        </g>
      ))}
    </svg>
  );
}

function ChapterCard({ s, t, dur, rtl }: K<'chapter'>) {
  const n = String(s.n).padStart(2, '0');
  const wipe = easeInOut(enter(t, 0, 0.9));
  return (
    <div className="relative m-auto flex w-full items-center justify-center gap-[4cqw]">
      <div className="pointer-events-none absolute -inset-[20cqw] bg-gradient-to-r from-transparent via-sky-400/25 to-transparent" style={{ transform: `translateX(${(wipe * 2 - 1) * 120}%) skewX(-20deg)` }} />
      <div className="relative text-[17cqw] font-black leading-none text-transparent" style={{ WebkitTextStroke: '0.25cqw rgba(125,211,252,.85)', ...pop(enter(t, 0.05, 0.8)), transform: `scale(${0.7 + easeBack(enter(t, 0.05, 0.8)) * 0.3 + (t / Math.max(1, dur)) * 0.05})` }}>{n}</div>
      <div className="relative max-w-[55cqw]">
        <div style={rise(enter(t, 0.25, 0.6))} className="text-[1.8cqw] font-bold uppercase tracking-[0.3em] text-cyan-300">{rtl ? 'الجزء' : 'Chapter'} {s.n}</div>
        <div className="overflow-hidden"><div className="text-[5.2cqw] font-black leading-[1.05] tracking-tight" style={{ transform: `translateY(${(1 - easeOut(enter(t, 0.4, 0.7))) * 110}%)` }}>{s.title}</div></div>
        {s.sub && <div style={rise(enter(t, 0.8, 0.6))} className="mt-[1cqw] text-[2.2cqw] text-blue-100/85">{s.sub}</div>}
      </div>
    </div>
  );
}

function Words({ s, t, beatStarts }: K<'words'>) {
  return (
    <div className="m-auto space-y-[1.6cqw] text-center">
      {s.lines.map((l, i) => {
        const v = enter(t, revealTime(i, s.lines.length, beatStarts, 0, s.at), 0.7);
        return (
          <div key={i} style={rise(v, 4)} className="text-[4.6cqw] font-extrabold leading-tight">
            {l.split(/(\*[^*]+\*)/).map((part, j) => part.startsWith('*') ? <span key={j} className="bg-gradient-to-r from-cyan-200 to-sky-400 bg-clip-text text-transparent">{part.slice(1, -1)}</span> : part)}
          </div>
        );
      })}
    </div>
  );
}

function Bullets({ s, t, beat, beatStarts, clock }: K<'bullets'>) {
  const lead = s.lead ?? 1;
  const n = s.items.length;
  const act = activeIndex(n, beat, beatStarts.length, lead, s.at);
  const cur = s.items[Math.max(0, act)];
  return (
    <div className="flex h-full w-full flex-col">
      <Heading text={s.title} t={t} />
      <div className="mt-[2.5cqw] grid flex-1 grid-cols-[1fr_30%] gap-[3cqw]">
        <ul className="space-y-[1.4cqw]">
          {s.items.map((it, i) => {
            const v = enter(t, revealTime(i, n, beatStarts, lead, s.at), 0.6);
            const on = i === act;
            return (
              <li key={i} style={{ ...rise(v, 2), opacity: clamp01(v * 1.4) * (act >= 0 && !on ? 0.55 : 1) }} className="flex items-center gap-[1.6cqw]">
                <Badge icon={it.icon ?? 'check'} active={on} v={v} size={4.6} />
                <div>
                  <div className="text-[2.6cqw] font-bold leading-tight">{it.text}</div>
                  {it.sub && <div className="text-[1.85cqw] leading-snug text-blue-100/80">{it.sub}</div>}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="relative grid place-items-center">
          {s.art && <Art name={s.art} t={t} clock={clock} beat={beat} className="h-full max-h-[30cqw] w-full" />}
          {!s.art && act >= 0 && cur.icon && (
            <div key={act} className="grid h-[22cqw] w-[22cqw] place-items-center rounded-full bg-gradient-to-br from-sky-400/30 to-blue-700/30 ring-1 ring-cyan-200/30" style={pop(enter(t, revealTime(act, n, beatStarts, lead, s.at), 0.7))}>
              <Icon name={cur.icon} className="h-[11cqw] w-[11cqw] text-cyan-100 drop-shadow-[0_0_2cqw_rgba(34,211,238,.7)]" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Cards({ s, t, beat, beatStarts, clock }: K<'cards'>) {
  const lead = s.lead ?? 1;
  const n = s.items.length;
  const act = activeIndex(n, beat, beatStarts.length, lead, s.at);
  const cols = n <= 4 ? 2 : 3;
  return (
    <div className="flex h-full w-full flex-col">
      <Heading text={s.title} t={t} />
      <div className="mt-[2.4cqw] flex flex-1 flex-wrap content-center justify-center gap-[1.8cqw]">
        {s.items.map((it, i) => {
          const v = enter(t, revealTime(i, n, beatStarts, lead, s.at), 0.65);
          const on = i === act;
          return (
            <div key={i} style={{ width: cols === 2 ? 'calc(50% - 0.9cqw)' : 'calc(33.333% - 1.2cqw)', opacity: clamp01(v * 1.5), transform: `translateY(${(1 - easeBack(v)) * 4 - (on ? 0.6 : 0) + Math.sin(clock * 1.3 + i * 1.1) * 0.25}cqw) scale(${on ? 1.03 : 1})` }}
              className={`flex items-center gap-[1.4cqw] rounded-[1.6cqw] p-[1.6cqw] ring-1 ${on ? 'bg-gradient-to-br from-sky-500/40 to-blue-700/40 ring-cyan-200/70 shadow-[0_1.5cqw_4cqw_-1cqw_rgba(34,211,238,.45)]' : 'bg-white/[.07] ring-white/15'}`}>
              <Badge icon={it.icon} active={on} v={v} size={cols === 2 ? 5.2 : 4.6} />
              <div className="min-w-0">
                <div className={`${cols === 2 ? 'text-[2.6cqw]' : 'text-[2.2cqw]'} font-bold leading-tight`}>{it.text}</div>
                {it.sub && <div className={`${cols === 2 ? 'text-[1.8cqw]' : 'text-[1.6cqw]'} leading-snug text-blue-100/80`}>{it.sub}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Flow({ s, t, beat, beatStarts, rtl, clock }: K<'flow' | 'cycle'>) {
  const lead = s.lead ?? 1;
  const steps = s.steps;
  const n = steps.length;
  const loop = s.kind === 'cycle' || ('loop' in s && !!s.loop);
  const act = activeIndex(n, beat, beatStarts.length, lead, s.at);
  const pos = steps.map((_, i) => {
    if (loop) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      return { x: 50 + Math.cos(a) * 30, y: 50 + Math.sin(a) * 36 };
    }
    if (n <= 4) return { x: ((i + 0.5) / n) * 100, y: 50 };
    const per = Math.ceil(n / 2);
    if (i < per) return { x: ((i + 0.5) / per) * 100, y: 25 };
    return { x: ((per - 1 - (i - per) + 0.5) / per) * 100, y: 75 };
  }).map((p) => (rtl ? { x: 100 - p.x, y: p.y } : p)); // Arabic reads the flow from the right
  const times = steps.map((_, i) => revealTime(i, n, beatStarts, lead, s.at));
  const wide = !loop && n <= 4;
  return (
    <div className="flex h-full w-full flex-col">
      <Heading text={s.title} t={t} />
      <div className="relative mt-[2cqw] flex-1">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          {pos.map((a, i) => {
            if (!loop && i === n - 1) return null;
            const b = pos[(i + 1) % n];
            const v = easeInOut(enter(t, times[(i + 1) % n] - 0.1, 0.6));
            if (v <= 0) return null;
            const ex = a.x + (b.x - a.x) * v, ey = a.y + (b.y - a.y) * v;
            const f = (clock * 0.6 + i * 0.37) % 1;
            return (
              <g key={i}>
                <line x1={a.x} y1={a.y} x2={ex} y2={ey} stroke="#7dd3fc" strokeOpacity={0.6} strokeWidth={0.5} vectorEffect="non-scaling-stroke" strokeDasharray="6 5" strokeDashoffset={-clock * 18} />
                {v >= 1 && <circle cx={a.x + (b.x - a.x) * f} cy={a.y + (b.y - a.y) * f} r={0.9} fill="#67e8f9" style={{ filter: 'drop-shadow(0 0 1px #22d3ee)' }} />}
              </g>
            );
          })}
        </svg>
        {steps.map((st, i) => {
          const v = enter(t, times[i], 0.6);
          const on = i === act;
          return (
            <div key={i} className="absolute" style={{ left: `${pos[i].x}%`, top: `${pos[i].y}%`, width: `${wide ? (n === 4 ? 17 : 19) : loop ? 19 : 18}cqw`, opacity: clamp01(v * 1.5), transform: `translate(-50%, calc(-50% + ${Math.sin(clock * 1.2 + i * 0.9) * 0.3}cqw)) scale(${(0.6 + easeBack(v) * 0.4) * (on ? 1.07 + Math.sin(clock * 3) * 0.015 : 1)})` }}>
              <div className={`flex flex-col items-center rounded-[1.6cqw] px-[1.2cqw] py-[1.2cqw] text-center ring-1 ${on ? 'bg-gradient-to-br from-sky-400 to-blue-600 ring-white shadow-[0_0_4cqw_rgba(34,211,238,.55)]' : 'bg-[#0b2466]/90 ring-sky-300/35'}`}>
                {st.icon && <Icon name={st.icon} className={`mb-[0.6cqw] h-[3.6cqw] w-[3.6cqw] ${on ? 'text-white' : 'text-cyan-200'}`} />}
                <div className="text-[2.05cqw] font-bold leading-tight">{st.text}</div>
                {st.sub && <div className={`mt-[0.4cqw] text-[1.5cqw] leading-snug ${on ? 'text-white/90' : 'text-blue-100/75'}`}>{st.sub}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Compare({ s, t, beatStarts, rtl }: K<'compare'>) {
  const B = beatStarts.length;
  const at = (b: number) => beatStarts[Math.min(B - 1, b)];
  const lAt = at(B > 2 ? 1 : 0), rAt = at(B > 2 ? 2 : 1);
  const verdictAt = B > 3 ? at(B - 1) : at(B - 1) + 1.2;
  const col = (side: 'left' | 'right', start: number) => {
    const c = s[side];
    const v = enter(t, start, 0.7);
    const L = side === 'left';
    return (
      <div className={`rounded-[1.8cqw] p-[2cqw] ring-1 ${L ? 'bg-white/[.07] ring-white/15' : 'bg-gradient-to-br from-sky-500/35 to-blue-700/35 ring-cyan-200/50'}`} style={{ opacity: clamp01(v * 1.5), transform: `translateX(${(1 - easeOut(v)) * (L === !rtl ? -8 : 8)}cqw)` }}>
        <div className="mb-[1.4cqw] flex items-center gap-[1.2cqw]">
          <Badge icon={c.icon} v={v} active={!L} size={4.4} />
          <div className={`text-[2.5cqw] font-extrabold ${L ? 'text-slate-100' : 'text-cyan-100'}`}>{c.h}</div>
        </div>
        <ul className="space-y-[1cqw]">
          {c.items.map((it, i) => (
            <li key={i} style={rise(enter(t, start + 0.35 + i * 0.3, 0.5), 1.5)} className="flex gap-[1cqw] text-[2.2cqw] leading-snug">
              <span className={L ? 'text-slate-300' : 'text-cyan-300'}>{L ? '•' : '+'}</span>{it}
            </li>
          ))}
        </ul>
      </div>
    );
  };
  const vs = enter(t, rAt - 0.2, 0.5);
  return (
    <div className="flex h-full w-full flex-col">
      <Heading text={s.title} t={t} />
      <div className="relative mt-[2.4cqw] grid grid-cols-2 gap-[3.4cqw]">
        {col('left', lAt)}
        {col('right', rAt)}
        <div className="absolute left-1/2 top-1/2 grid h-[5.4cqw] w-[5.4cqw] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#030a1f] text-[1.8cqw] font-black text-cyan-200 ring-2 ring-cyan-300/60" style={pop(vs)}>VS</div>
      </div>
      {s.verdict && (
        <div className="mt-auto flex items-center gap-[1.2cqw] rounded-[1.4cqw] bg-white/10 px-[2cqw] py-[1.2cqw] text-[2.1cqw] font-semibold ring-1 ring-cyan-200/30" style={rise(enter(t, verdictAt, 0.6), 2)}>
          <Icon name="spark" className="h-[3cqw] w-[3cqw] shrink-0 text-cyan-300" />{s.verdict}
        </div>
      )}
    </div>
  );
}

function Stat({ s, t, beatStarts }: K<'stat'>) {
  const v = easeOut(enter(t, 0.3, 1.8));
  const val = (s.value * v).toFixed(s.decimals ?? 0);
  return (
    <div className="m-auto flex flex-col items-center text-center">
      <div style={rise(enter(t, 0, 0.6))} className="text-[3cqw] font-bold text-sky-200">{s.title}</div>
      <div className="relative my-[1.5cqw] grid h-[26cqw] w-[26cqw] place-items-center">
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx={50} cy={50} r={44} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth={5} />
          <circle cx={50} cy={50} r={44} fill="none" stroke="url(#mgStatG)" strokeWidth={5} strokeLinecap="round" strokeDasharray={276.5} strokeDashoffset={276.5 * (1 - v)} />
          <defs><linearGradient id="mgStatG"><stop offset="0" stopColor="#67e8f9" /><stop offset="1" stopColor="#3b82f6" /></linearGradient></defs>
        </svg>
        <div dir="ltr" className="text-[7cqw] font-black tabular-nums" style={{ textShadow: '0 0 3cqw rgba(56,189,248,.6)' }}>{s.prefix}{val}{s.suffix}</div>
      </div>
      <div style={rise(enter(t, beatStarts[1] ?? 1.5, 0.6))} className="max-w-[70cqw] text-[2.4cqw] text-blue-100">{s.caption}</div>
    </div>
  );
}

function Chat({ s, t, beatStarts, clock }: K<'chat'>) {
  const n = s.messages.length;
  return (
    <div className="flex h-full w-full flex-col">
      {s.title && <Heading text={s.title} t={t} />}
      <div className="mx-auto mt-[2cqw] flex w-[78cqw] flex-1 flex-col justify-center gap-[1.4cqw]">
        {s.messages.map((m, i) => {
          const at = revealTime(i, n, beatStarts, 0, s.at, 0.6);
          const v = enter(t, at, 0.5);
          if (v <= 0) return null;
          const ai = m.role === 'ai' || m.role === 'tool';
          const typing = ai && t - at < 0.9;
          const chars = ai ? Math.floor(clamp01((t - at - 0.9) / Math.max(0.8, m.text.length * 0.025)) * m.text.length) : m.text.length;
          return (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`} style={rise(v, 2)}>
              <div className={`max-w-[80%] rounded-[1.6cqw] px-[1.8cqw] py-[1.1cqw] text-[2.1cqw] leading-snug ring-1 ${m.role === 'user' ? 'rounded-br-[0.4cqw] bg-gradient-to-br from-sky-500 to-blue-600 ring-white/30' : m.role === 'sys' ? 'bg-amber-300/15 text-amber-100 ring-amber-200/40' : m.role === 'tool' ? 'bg-emerald-400/15 font-mono text-emerald-100 ring-emerald-300/40' : 'rounded-bl-[0.4cqw] bg-white/10 ring-white/20'}`}>
                {typing ? (
                  <span className="flex gap-[0.6cqw] py-[0.6cqw]">{[0, 1, 2].map((d) => <span key={d} className="h-[1cqw] w-[1cqw] rounded-full bg-white/80" style={{ opacity: 0.3 + 0.7 * Math.abs(Math.sin(clock * 5 + d)) }} />)}</span>
                ) : (
                  <>{m.text.slice(0, chars)}{chars < m.text.length && <span className="opacity-60">▍</span>}</>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const TOKEN_HUES = ['bg-sky-400/30 ring-sky-300/60', 'bg-violet-400/25 ring-violet-300/60', 'bg-emerald-400/25 ring-emerald-300/60', 'bg-amber-300/25 ring-amber-200/60', 'bg-rose-400/25 ring-rose-300/60'];

function Tokens({ s, t, beatStarts, rtl }: K<'tokens'>) {
  const toks = useMemo(() => roughTokens(s.text), [s.text]);
  const splitAt = beatStarts[1] ?? 2;
  const sp = easeInOut(enter(t, splitAt - 0.4, 1.2));
  const shown = Math.floor(clamp01((t - 0.3) / 1.6) * s.text.length);
  return (
    <div className="flex h-full w-full flex-col">
      <Heading text={s.title} t={t} />
      <div className="m-auto flex w-full flex-col items-center">
        {sp <= 0 ? (
          <div className="rounded-[1.4cqw] bg-white/10 px-[2.4cqw] py-[1.6cqw] font-mono text-[3cqw] ring-1 ring-white/20" dir="ltr">{s.text.slice(0, shown)}<span className="opacity-60">▍</span></div>
        ) : (
          <div className="flex flex-wrap justify-center font-mono text-[3cqw]" dir="ltr" style={{ gap: `${sp * 0.9}cqw` }}>
            {toks.map((tk, i) => {
              const v = enter(t, splitAt - 0.4 + i * 0.07, 0.4);
              return <span key={i} className={`whitespace-pre rounded-[0.8cqw] px-[0.5cqw] py-[0.4cqw] ring-1 ${TOKEN_HUES[i % TOKEN_HUES.length]}`} style={{ transform: `translateY(${(1 - easeBack(v)) * -1.5}cqw)`, opacity: 0.4 + 0.6 * v }}>{tk.replace(/^ /, '·')}</span>;
            })}
          </div>
        )}
        <div className="mt-[3cqw] flex items-baseline gap-[1cqw]" style={rise(enter(t, splitAt, 0.6))}>
          <span className="text-[6cqw] font-black tabular-nums text-cyan-200">{Math.round(easeOut(enter(t, splitAt, 1.2)) * toks.length)}</span>
          <span className="text-[2.4cqw] text-blue-100">{rtl ? `tokens · ${s.text.length} حرف · تقسيم توضيحي` : `tokens · ${s.text.length} characters · illustrative split`}</span>
        </div>
        {s.note && <div className="mt-[1.6cqw] rounded-full bg-white/10 px-[2cqw] py-[0.8cqw] text-[1.9cqw] text-blue-100 ring-1 ring-white/15" style={rise(enter(t, beatStarts[Math.min(2, beatStarts.length - 1)] ?? 4, 0.6))}>{s.note}</div>}
      </div>
    </div>
  );
}

function Code({ s, t, beatStarts, clock }: K<'code'>) {
  const total = s.lines.join('\n').length;
  const typed = Math.floor(clamp01((t - 0.4) / Math.max(1.5, total * 0.03)) * total);
  let left = typed;
  const errAt = beatStarts[1] ?? 3;
  const err = enter(t, errAt, 0.5);
  const shake = err > 0 && err < 1 ? Math.sin(clock * 60) * (1 - err) * 0.6 : 0;
  // Shrink long lines to fit the 80cqw window (monospace ≈ 0.6em per character); wrap anything still too long.
  const longest = Math.max(...s.lines.map((l) => l.length), 1);
  const fontCqw = Math.max(1.35, Math.min(2.1, 116 / longest, 17 / s.lines.length)); // nine lines still fit the frame
  return (
    <div className="flex h-full w-full flex-col">
      <Heading text={s.title} t={t} />
      <div dir="ltr" className="mx-auto mt-[2.2cqw] w-[80cqw] overflow-hidden rounded-[1.6cqw] bg-[#020617]/90 ring-1 ring-white/15 shadow-[0_2cqw_5cqw_-2cqw_rgba(0,0,0,.8)]" style={{ ...rise(enter(t, 0, 0.6)), marginLeft: `calc(50% - 40cqw + ${shake}cqw)` }}>
        <div className="flex items-center gap-[0.8cqw] bg-white/[.06] px-[1.6cqw] py-[0.9cqw]">
          {['bg-rose-400', 'bg-amber-300', 'bg-emerald-400'].map((c) => <span key={c} className={`h-[1.1cqw] w-[1.1cqw] rounded-full ${c}`} />)}
          <span className="ml-[1cqw] text-[1.6cqw] text-slate-400">{s.file ?? `response.${s.lang ?? 'txt'}`}</span>
        </div>
        <pre className="whitespace-pre-wrap break-words px-[2cqw] py-[1.6cqw] font-mono leading-[1.6]" style={{ fontSize: `${fontCqw}cqw` }}>
          {s.lines.map((ln, i) => {
            const take = Math.max(0, Math.min(ln.length, left));
            left -= ln.length + 1;
            const mark = s.highlight?.includes(i) && err > 0;
            const bad = mark && !!s.error;
            return (
              <div key={i} className={`rounded-[0.4cqw] ${bad ? 'bg-rose-500/20 ring-1 ring-rose-400/60' : mark ? 'bg-sky-400/20 ring-1 ring-sky-300/60' : ''}`}>
                <span className="mr-[1.6cqw] select-none text-slate-600">{i + 1}</span>
                <span className="text-sky-100">{ln.slice(0, take)}</span>
                {take < ln.length && left + ln.length + 1 >= 0 && take > 0 && <span className="opacity-60">▍</span>}
              </div>
            );
          })}
        </pre>
      </div>
      {s.error && (
        <div className="mx-auto mt-[1.8cqw] flex items-center gap-[1cqw] rounded-[1.2cqw] bg-rose-500/20 px-[2cqw] py-[1cqw] font-mono text-[2cqw] text-rose-100 ring-1 ring-rose-300/50" style={pop(err)}>
          <Icon name="warn" className="h-[2.8cqw] w-[2.8cqw] text-rose-300" />{s.error}
        </div>
      )}
      {s.fix && beatStarts.length > 2 && (
        <div className="mx-auto mt-[1.4cqw] flex items-center gap-[1cqw] rounded-full bg-emerald-400/15 px-[2cqw] py-[0.8cqw] text-[1.9cqw] text-emerald-100 ring-1 ring-emerald-300/40" style={rise(enter(t, beatStarts[2], 0.6), 2)}>
          <Icon name="check" className="h-[2.4cqw] w-[2.4cqw]" />{s.fix}
        </div>
      )}
    </div>
  );
}

function barValue(value: number, v: number, unit: string): string {
  const u = unit.trim();
  const shown = value * v;
  const decimals = Number.isInteger(value) ? 0 : Math.min(value < 1 ? 3 : 2, String(value).split('.')[1]?.length ?? 1);
  const num = decimals === 0 ? Math.round(shown).toLocaleString('en-US') : shown.toFixed(decimals);
  if (u === '$') return `$${num}`;
  return u === '%' || u === '×' ? `${num}${u}` : `${num} ${u}`;
}

function Bars({ s, t, beatStarts }: K<'bars'>) {
  const max = Math.max(...s.bars.map((b) => b.value));
  const n = s.bars.length;
  // Five or more bars get a denser layout so the list and its note stay on screen.
  const k = n <= 4 ? 1 : Math.max(0.5, 3.3 / n);
  return (
    <div className="flex h-full w-full flex-col">
      <Heading text={s.title} t={t} />
      <div className="flex flex-col" style={{ marginTop: `${3 * k}cqw`, gap: `${2 * k}cqw` }}>
        {s.bars.map((b, i) => {
          const at = revealTime(i, n, beatStarts, 0, s.at);
          const v = easeOut(enter(t, at, 1.1));
          const last = i === n - 1;
          return (
            <div key={i} style={{ opacity: clamp01(enter(t, at, 0.3) * 2) }}>
              <div className="flex justify-between" style={{ fontSize: `${2.1 * Math.max(0.78, k)}cqw`, marginBottom: `${0.6 * k}cqw` }}><span className={last ? 'font-bold text-cyan-100' : 'text-blue-100'}>{b.label}</span><span className="font-bold tabular-nums" dir="ltr">{s.unit ? barValue(b.value, v, s.unit) : ''}</span></div>
              <div className="overflow-hidden rounded-full bg-white/10" style={{ height: `${3.2 * k}cqw` }}>
                <div className={`h-full rounded-full ${last ? 'bg-gradient-to-r from-cyan-300 to-sky-500 shadow-[0_0_2cqw_rgba(34,211,238,.6)]' : 'bg-gradient-to-r from-blue-500 to-sky-400'}`} style={{ width: `${(b.value / max) * 100 * v}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      {s.note && <div className="mt-auto pb-[1.5cqw] flex items-center gap-[1cqw] text-[1.8cqw] text-amber-100/90" style={rise(enter(t, beatStarts[beatStarts.length - 1], 0.6), 1.5)}><Icon name="warn" className="h-[2.4cqw] w-[2.4cqw] text-amber-300" />{s.note}</div>}
    </div>
  );
}

function Stack({ s, t, beat, beatStarts }: K<'stack'>) {
  const lead = s.lead ?? 1;
  const n = s.layers.length;
  const act = activeIndex(n, beat, beatStarts.length, lead, s.at);
  const fill = s.layers.reduce((a, _, i) => a + easeOut(enter(t, revealTime(i, n, beatStarts, lead, s.at), 0.8)), 0) / n;
  return (
    <div className="flex h-full w-full flex-col">
      <Heading text={s.title} t={t} />
      <div className={`mt-[2cqw] flex flex-1 gap-[3cqw] ${n >= 5 ? 'pb-[3.5cqw]' : ''}`}>
        <div className={`flex flex-1 flex-col-reverse justify-center ${n >= 5 ? 'gap-[0.6cqw]' : 'gap-[1cqw]'}`}>
          {s.layers.map((l, i) => {
            const v = enter(t, revealTime(i, n, beatStarts, lead, s.at), 0.7);
            const on = i === act;
            return (
              <div key={i} style={{ opacity: clamp01(v * 1.6), transform: `translateY(${(1 - easeBack(v)) * -6}cqw)` }}
                className={`flex items-center gap-[1.4cqw] rounded-[1.4cqw] px-[1.8cqw] ${n >= 5 ? 'py-[0.55cqw]' : 'py-[1.1cqw]'} ring-1 ${on ? 'bg-gradient-to-r from-sky-500/60 to-blue-600/50 ring-cyan-200/70' : 'bg-white/[.08] ring-white/15'}`}>
                <Badge icon={l.icon} v={v} active={on} size={n >= 5 ? 3.4 : 4} />
                <div className="min-w-0">
                  <div className="text-[2.3cqw] font-bold leading-tight">{l.text}</div>
                  {l.sub && <div className="text-[1.65cqw] leading-snug text-blue-100/80">{l.sub}</div>}
                </div>
              </div>
            );
          })}
        </div>
        {s.meter && <div className="flex w-[7cqw] flex-col items-center">
          <div className="relative w-[2.4cqw] flex-1 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/15">
            <div className="absolute inset-x-0 bottom-0 rounded-full bg-gradient-to-t from-blue-500 via-sky-400 to-cyan-200" style={{ height: `${fill * 100}%` }} />
          </div>
          <div className="mt-[0.8cqw] text-[1.6cqw] font-bold tabular-nums text-cyan-200">{Math.round(fill * 100)}%</div>
        </div>}
      </div>
    </div>
  );
}

function Equation({ s, t, beatStarts }: K<'equation'>) {
  const html = useMemo(() => katex.renderToString(s.tex, { displayMode: true, throwOnError: false, output: 'html' }), [s.tex]);
  const v = enter(t, 0.3, 1);
  const parts = s.parts ?? [];
  // Long one-line formulas shrink to fit the stage instead of running off the edge.
  const boxRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  useLayoutEffect(() => {
    const box = boxRef.current;
    const stage = box?.closest('.\\@container') as HTMLElement | null;
    const k = box?.querySelector('.katex') as HTMLElement | null;
    if (!box || !stage || !k) return;
    // Measure at the base size, then scale; re-measure when KaTeX fonts finish loading or the stage resizes.
    const measure = () => {
      const base = parseFloat(getComputedStyle(box).fontSize) || 1;
      const natural = k.scrollWidth * ((stage.clientWidth * 0.036) / base);
      const room = stage.clientWidth * 0.84;
      setFit(natural > room ? room / natural : 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    document.fonts?.ready.then(measure);
    return () => { ro.disconnect(); };
  }, [html]);
  return (
    <div className="flex h-full w-full flex-col">
      <Heading text={s.title} t={t} />
      <div className="m-auto flex flex-col items-center">
        <div ref={boxRef} dir="ltr" className="rounded-[2cqw] bg-white/[.06] px-[4cqw] py-[1.6cqw] ring-1 ring-cyan-200/30 [&_.katex-display]:m-0" style={{ fontSize: `${3.6 * fit}cqw`, clipPath: `inset(0 ${(1 - easeInOut(v)) * 100}% 0 0)`, textShadow: '0 0 2cqw rgba(56,189,248,.45)' }} dangerouslySetInnerHTML={{ __html: html }} />
        <div className="mt-[2.4cqw] flex flex-wrap justify-center gap-[1.4cqw]">
          {parts.map((pt, i) => (
            <div key={i} className="flex items-center gap-[1cqw] rounded-full bg-white/10 py-[0.6cqw] ps-[0.6cqw] pe-[1.8cqw] ring-1 ring-white/20" style={pop(enter(t, (beatStarts[1] ?? 2) * 0.35 + 1 + i * 0.5, 0.6))}>
              <span className="grid min-w-[4cqw] place-items-center rounded-full bg-gradient-to-br from-cyan-300 to-sky-500 px-[1cqw] py-[0.3cqw] text-[1.8cqw] font-black text-[#03102e]" dir="auto">{pt.label}</span>
              <span className="text-[1.9cqw] text-blue-50">{pt.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Dist({ s, t, beat, beatStarts }: K<'dist'>) {
  const temps = s.temps;
  const logits = s.tokens.map((x) => x.logit);
  const cur = temps[Math.min(beat, temps.length - 1)];
  const prev = temps[Math.max(0, Math.min(beat, temps.length - 1) - 1)];
  const k = beat === 0 ? 1 : easeInOut(enter(t, beatStarts[beat], 0.9));
  const T = prev + (cur - prev) * k;
  const probs = softmaxT(logits, T);
  const grow = easeOut(enter(t, 0.6, 1.2));
  const topP = beat >= 3;
  let cum = 0;
  const keep = probs.map((p) => { const inSet = cum < 0.9; cum += p; return inSet; });
  return (
    <div className="flex h-full w-full flex-col">
      <Heading text={s.title} t={t} />
      {s.prompt && <div dir="ltr" className="mt-[1.6cqw] font-mono text-[2.3cqw] text-blue-100" style={rise(enter(t, 0.2, 0.6))}>{s.prompt}</div>}
      <div dir="ltr" className="mt-[1.6cqw] flex flex-1 gap-[3cqw]">
        <div className="flex flex-1 items-end gap-[2cqw] border-b border-white/25 pb-[0.4cqw]">
          {s.tokens.map((tk, i) => {
            const h = probs[i] * grow;
            const top = i === probs.indexOf(Math.max(...probs));
            const dim = topP && !keep[i];
            return (
              <div key={i} className="flex flex-1 flex-col items-center justify-end" style={{ height: '100%', opacity: dim ? 0.25 : 1 }}>
                <div className="mb-[0.6cqw] text-[1.9cqw] font-bold tabular-nums">{Math.round(probs[i] * 100)}%</div>
                <div className={`w-full rounded-t-[1cqw] ${top ? 'bg-gradient-to-t from-sky-500 to-cyan-200 shadow-[0_0_2.5cqw_rgba(34,211,238,.6)]' : 'bg-gradient-to-t from-blue-700 to-sky-400/80'}`} style={{ height: `${h * 78}%` }} />
                <div className="mt-[0.8cqw] font-mono text-[1.9cqw]">{tk.label}</div>
              </div>
            );
          })}
        </div>
        <div className="flex w-[18cqw] flex-col items-center justify-center gap-[1cqw]">
          <div className="text-[1.7cqw] font-bold uppercase tracking-widest text-blue-200">Temperature</div>
          <div className="relative h-[18cqw] w-[2cqw] rounded-full bg-gradient-to-t from-sky-300 via-violet-400 to-rose-400">
            <div className="absolute left-1/2 h-[3.4cqw] w-[3.4cqw] -translate-x-1/2 translate-y-1/2 rounded-full bg-white shadow-[0_0_2cqw_rgba(255,255,255,.8)]" style={{ bottom: `${clamp01(T / 2) * 100}%` }} />
          </div>
          <div className="text-[4.4cqw] font-black tabular-nums">{T.toFixed(1)}</div>
          {topP && <div className="rounded-full bg-white/10 px-[1.4cqw] py-[0.5cqw] text-[1.7cqw] ring-1 ring-white/20" style={pop(enter(t, beatStarts[3], 0.5))}>top-p 0.9</div>}
        </div>
      </div>
    </div>
  );
}

function Callout({ s, t, beatStarts, rtl }: K<'callout'>) {
  const words = splitWords(s.text, rtl);
  const tone = s.tone === 'warn' ? { icon: 'warn' as const, c: 'text-amber-300', bar: 'from-amber-300 to-rose-400' } : s.tone === 'tip' ? { icon: 'bolt' as const, c: 'text-emerald-300', bar: 'from-emerald-300 to-cyan-400' } : { icon: 'spark' as const, c: 'text-cyan-300', bar: 'from-cyan-300 to-blue-500' };
  return (
    <div className="m-auto flex max-w-[78cqw] flex-col items-center text-center">
      <span style={pop(enter(t, 0, 0.7))} className={`mb-[2cqw] grid h-[9cqw] w-[9cqw] place-items-center rounded-full bg-white/10 ring-1 ring-white/20 ${tone.c}`}><Icon name={tone.icon} className="h-[5cqw] w-[5cqw]" /></span>
      <div className="flex flex-wrap justify-center gap-x-[1.2cqw] text-[4.4cqw] font-extrabold leading-tight">
        {words.map((w, i) => <span key={i} style={rise(enter(t, 0.3 + i * 0.09, 0.5), 2)}>{w}</span>)}
      </div>
      <div className={`mt-[2cqw] h-[0.45cqw] rounded-full bg-gradient-to-r ${tone.bar}`} style={{ width: `${easeInOut(enter(t, 0.6 + words.length * 0.09, 0.8)) * 40}cqw` }} />
      {s.source && <div className="mt-[1.6cqw] text-[2cqw] text-blue-100/85" style={rise(enter(t, beatStarts[1] ?? 2, 0.6))}>{s.source}</div>}
    </div>
  );
}

function Takeaway({ s, t, beat, beatStarts }: K<'takeaway'>) {
  const lead = s.lead ?? 1;
  const n = s.points.length;
  const act = activeIndex(n, beat, beatStarts.length, lead, s.at);
  return (
    <div className="flex h-full w-full flex-col">
      <Heading text={s.title} t={t} />
      <ul className={`mt-[2.2cqw] grid flex-1 content-center gap-x-[3cqw] gap-y-[1.6cqw] ${n > 4 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {s.points.map((pt, i) => {
          const at = revealTime(i, n, beatStarts, lead, s.at);
          const v = enter(t, at, 0.6);
          const d = easeInOut(enter(t, at + 0.2, 0.5));
          return (
            <li key={i} style={rise(v, 2)} className={`flex items-center gap-[1.4cqw] rounded-[1.4cqw] p-[1.2cqw] ring-1 ${i === act ? 'bg-sky-500/25 ring-cyan-200/50' : 'bg-white/[.06] ring-white/10'}`}>
              <svg viewBox="0 0 24 24" className="h-[4.2cqw] w-[4.2cqw] shrink-0" aria-hidden>
                <circle cx={12} cy={12} r={11} fill="url(#mgTk)" />
                <path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke="#03102e" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={20} strokeDashoffset={20 * (1 - d)} />
                <defs><linearGradient id="mgTk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a5f3fc" /><stop offset="1" stopColor="#38bdf8" /></linearGradient></defs>
              </svg>
              <span className="text-[2.2cqw] font-semibold leading-snug">{pt}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Sketch({ s, t, beat, beatStarts, clock }: K<'sketch'>) {
  const labels = s.labels ?? [];
  const lead = s.lead ?? 1;
  const right = s.side === 'right';
  const art = (
    <div className="relative grid place-items-center" style={{ opacity: clamp01(t / 0.4) }}>
      <div className="absolute inset-[8%] rounded-full bg-[radial-gradient(closest-side,rgba(56,189,248,.18),transparent)]" style={{ transform: `scale(${1 + Math.sin(clock * 1.4) * 0.04})` }} />
      <Art name={s.art} t={t} clock={clock} beat={beat} className="relative h-full max-h-[38cqw] w-full" />
    </div>
  );
  const text = (
    <div className="flex flex-col justify-center">
      <Heading text={s.title} t={t} at={0.2} />
      {s.caption && <p className="mt-[1.6cqw] text-[2.3cqw] leading-snug text-blue-100/90" style={rise(enter(t, 0.6, 0.6), 2)}>{s.caption}</p>}
      <ul className="mt-[1.8cqw] space-y-[1.1cqw]">
        {labels.map((l, i) => {
          const v = enter(t, revealTime(i, labels.length, beatStarts, lead, s.at), 0.55);
          const on = activeIndex(labels.length, beat, beatStarts.length, lead, s.at) === i;
          return (
            <li key={i} style={rise(v, 1.6)} className="flex items-center gap-[1.2cqw] text-[2.3cqw] font-semibold">
              <span className={`h-[1.4cqw] w-[1.4cqw] shrink-0 rounded-full ${on ? 'bg-cyan-300 shadow-[0_0_1.5cqw_#22d3ee]' : 'bg-sky-400/50'}`} />
              <span className={on ? 'text-white' : 'text-blue-100/80'}>{l}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
  return <div className="grid h-full w-full grid-cols-[1.1fr_1fr] items-center gap-[3cqw]">{right ? <>{text}{art}</> : <>{art}{text}</>}</div>;
}

/** Questions are always in English (see withEnglishQuestions), so this scene is laid out left to right. */
function Checkpoint({ s, t, beat, beatStarts, chosen, onChoose }: K<'checkpoint'>) {
  const revealAt = beatStarts[1] ?? Infinity;
  const revealed = beat >= 1;
  const rv = enter(t, revealAt, 0.6);
  const L = 'ABCD';
  return (
    <div className="flex h-full w-full flex-col" dir="ltr" lang="en">
      <div className="flex items-center gap-[1.2cqw]" style={rise(enter(t, 0, 0.5))}>
        <span className="rounded-full bg-gradient-to-r from-amber-300 to-orange-400 px-[1.6cqw] py-[0.5cqw] text-[1.7cqw] font-black uppercase tracking-widest text-[#1a0f00]">{s.predict ? 'Predict' : 'Checkpoint'}</span>
        <span className="text-[1.8cqw] text-blue-100/80">{revealed ? 'Here is the answer' : onChoose ? 'Tap your answer' : 'Pause and think'}</span>
      </div>
      <h3 className="mt-[1.4cqw] text-[3.2cqw] font-extrabold leading-tight" style={rise(enter(t, 0.15, 0.6))}>{s.question}</h3>
      <div className="mt-[2cqw] grid grid-cols-2 gap-[1.4cqw]">
        {shuffleSeeded(s.options.map((o, i) => ({ o, i })), s.question).map(({ o, i }, pos) => {
          const v = enter(t, 0.5 + pos * 0.15, 0.5);
          const right = revealed && i === s.answer;
          const wrong = revealed && chosen === i && i !== s.answer;
          const picked = !revealed && chosen === i;
          return (
            <button
              key={i}
              type="button"
              disabled={!onChoose || revealed}
              onClick={(e) => { e.stopPropagation(); onChoose?.(i); }}
              style={{ ...rise(v, 1.5), transform: `${rise(v, 1.5).transform} scale(${right ? 1 + rv * 0.03 : 1})` }}
              className={`flex items-center gap-[1.2cqw] rounded-[1.4cqw] p-[1.4cqw] text-start text-[2.1cqw] leading-snug ring-1 transition-colors ${right ? 'bg-emerald-400/25 ring-emerald-300' : wrong ? 'bg-rose-500/25 ring-rose-300' : picked ? 'bg-sky-500/35 ring-cyan-200' : 'bg-white/[.07] ring-white/20'} ${onChoose && !revealed ? 'cursor-pointer hover:bg-white/15' : 'cursor-default'} ${revealed && !right && !wrong ? 'opacity-50' : ''}`}
            >
              <span className={`grid h-[3.4cqw] w-[3.4cqw] shrink-0 place-items-center rounded-full text-[1.8cqw] font-black ${right ? 'bg-emerald-300 text-[#03210f]' : wrong ? 'bg-rose-300 text-[#2a0410]' : 'bg-white/15'}`}>{right ? '✓' : wrong ? '✗' : L[pos]}</span>
              {o}
            </button>
          );
        })}
      </div>
      {revealed && <div className="mt-[1.8cqw] flex items-start gap-[1cqw] rounded-[1.4cqw] bg-white/10 p-[1.4cqw] text-[2cqw] leading-snug ring-1 ring-cyan-200/30" style={rise(enter(t, revealAt + 0.3, 0.6), 2)}><Icon name="spark" className="mt-[0.2cqw] h-[2.6cqw] w-[2.6cqw] shrink-0 text-cyan-300" />{s.why}</div>}
    </div>
  );
}
