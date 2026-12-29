/**
 * Lightweight animated SVG illustrations (SMIL + CSS, no JS per frame) so each track and chapter
 * shows at a glance what it teaches. Paused automatically for reduced-motion users by the global CSS rule.
 */
import type { TrackId } from '../content/types';

const BLUE = '#3b82f6';
const CYAN = '#22d3ee';
const NAVY = '#0b1f5c';

function Pulse({ path, dur = '2.4s', delay = '0s', r = 3, color = CYAN }: { path: string; dur?: string; delay?: string; r?: number; color?: string }) {
  return (
    <circle r={r} fill={color}>
      <animateMotion dur={dur} begin={delay} repeatCount="indefinite" path={path} />
    </circle>
  );
}

/** Track A: a request flows from the user through context into the model and out to tools, memory and evals. */
function ArchitectArt() {
  const n = (x: number, y: number, label: string, w = 64) => (
    <g>
      <rect x={x - w / 2} y={y - 14} width={w} height={28} rx={8} fill="#fff" fillOpacity={0.1} stroke="#93c5fd" strokeOpacity={0.6} />
      <text x={x} y={y + 4} textAnchor="middle" fontSize={10} fill="#e0f2fe" fontWeight={600}>{label}</text>
    </g>
  );
  const p1 = 'M44 90 L112 90';
  const p2 = 'M176 90 L218 90';
  const p3 = 'M250 76 L300 36';
  const p4 = 'M250 90 L300 90';
  const p5 = 'M250 104 L300 144';
  return (
    <svg viewBox="0 0 352 180" className="h-full w-full" aria-hidden>
      {[p1, p2, p3, p4, p5].map((d) => <path key={d} d={d} stroke="#60a5fa" strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="4 4" fill="none"><animate attributeName="stroke-dashoffset" from="8" to="0" dur="0.8s" repeatCount="indefinite" /></path>)}
      {n(26, 90, 'You', 40)}
      {n(144, 90, 'Context')}
      <g>
        <circle cx={234} cy={90} r={22} fill={BLUE} fillOpacity={0.35} stroke={CYAN} strokeWidth={1.5}>
          <animate attributeName="r" values="20;24;20" dur="2.6s" repeatCount="indefinite" />
        </circle>
        <text x={234} y={94} textAnchor="middle" fontSize={11} fill="#fff" fontWeight={700}>LLM</text>
      </g>
      {n(322, 30, 'Tools', 54)}
      {n(322, 90, 'Memory', 54)}
      {n(322, 150, 'Evals', 54)}
      <Pulse path={p1} dur="1.6s" />
      <Pulse path={p2} dur="1.6s" delay="0.8s" />
      <Pulse path={p3} dur="1.8s" delay="1.2s" color="#a5b4fc" />
      <Pulse path={p4} dur="1.8s" delay="1.5s" color="#a5b4fc" />
      <Pulse path={p5} dur="1.8s" delay="1.8s" color="#a5b4fc" />
    </svg>
  );
}

/** Track B: you at the centre, routing work to the platform that fits it. */
function OperatorArt() {
  const names = ['Claude', 'ChatGPT', 'Gemini', 'Copilot'];
  return (
    <svg viewBox="0 0 340 180" className="h-full w-full" aria-hidden>
      <ellipse cx={170} cy={90} rx={120} ry={62} fill="none" stroke="#60a5fa" strokeOpacity={0.35} strokeDasharray="3 5" />
      <ellipse cx={170} cy={90} rx={70} ry={36} fill="none" stroke="#60a5fa" strokeOpacity={0.25} />
      <circle cx={170} cy={90} r={22} fill={BLUE} fillOpacity={0.4} stroke={CYAN} strokeWidth={1.5}>
        <animate attributeName="r" values="20;24;20" dur="2.4s" repeatCount="indefinite" />
      </circle>
      <text x={170} y={94} textAnchor="middle" fontSize={11} fill="#fff" fontWeight={700}>You</text>
      {names.map((nm, i) => {
        const begin = `${-i * 3}s`;
        return (
          <g key={nm}>
            <animateMotion dur="12s" begin={begin} repeatCount="indefinite" path="M290 90 A120 62 0 1 1 50 90 A120 62 0 1 1 290 90" />
            <rect x={-30} y={-12} width={60} height={24} rx={12} fill={NAVY} stroke={i % 2 ? CYAN : '#93c5fd'} strokeWidth={1.2} />
            <text y={4} textAnchor="middle" fontSize={10} fill="#e0f2fe" fontWeight={600}>{nm}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Track C: one person's skill multiplies into a team, a classroom and a startup. */
function MultiplierArt() {
  const kids = [[250, 34, 'Team'], [270, 90, 'Students'], [250, 146, 'Startup']] as const;
  return (
    <svg viewBox="0 0 340 180" className="h-full w-full" aria-hidden>
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={90} cy={90} r={20} fill="none" stroke={CYAN} strokeOpacity={0.6}>
          <animate attributeName="r" values="20;80" dur="3s" begin={`${i}s`} repeatCount="indefinite" />
          <animate attributeName="stroke-opacity" values="0.6;0" dur="3s" begin={`${i}s`} repeatCount="indefinite" />
        </circle>
      ))}
      <circle cx={90} cy={90} r={22} fill={BLUE} fillOpacity={0.45} stroke={CYAN} strokeWidth={1.5} />
      <text x={90} y={94} textAnchor="middle" fontSize={11} fill="#fff" fontWeight={700}>You</text>
      {kids.map(([x, y, label], i) => {
        const d = `M112 90 Q180 ${y} ${x - 34} ${y}`;
        return (
          <g key={label}>
            <path d={d} stroke="#60a5fa" strokeOpacity={0.5} fill="none" strokeWidth={1.5} />
            <Pulse path={d} dur="2s" delay={`${i * 0.5}s`} />
            <rect x={x - 34} y={y - 13} width={68} height={26} rx={8} fill="#fff" fillOpacity={0.1} stroke="#93c5fd" strokeOpacity={0.6} />
            <text x={x} y={y + 4} textAnchor="middle" fontSize={10} fill="#e0f2fe" fontWeight={600}>{label}</text>
            {[0, 1, 2].map((k) => <circle key={k} cx={x + 42 + k * 9} cy={y} r={3} fill="#93c5fd"><animate attributeName="opacity" values="0.2;1;0.2" dur="1.5s" begin={`${k * 0.2 + i * 0.3}s`} repeatCount="indefinite" /></circle>)}
          </g>
        );
      })}
    </svg>
  );
}

export function TrackArt({ track }: { track: TrackId }) {
  return track === 'A' ? <ArchitectArt /> : track === 'B' ? <OperatorArt /> : track === 'C' ? <MultiplierArt /> : <ArchitectArt />;
}

/** The path through the stages with a marker at the learner's position. */
export function PathArt({ pct }: { pct: number }) {
  // Two cubic segments; the second's first control point mirrors the first's last (the S command).
  const SEG: [number, number][][] = [
    [[20, 120], [90, 20], [150, 150], [220, 70]],
    [[220, 70], [290, -10], [320, 40], [380, 30]],
  ];
  const d = 'M20 120 C 90 20, 150 150, 220 70 S 320 40, 380 30';
  const at = (seg: number, t: number) => {
    const [a, b, c, e] = SEG[seg];
    const u = 1 - t;
    const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return { x: k[0] * a[0] + k[1] * b[0] + k[2] * c[0] + k[3] * e[0], y: k[0] * a[1] + k[1] * b[1] + k[2] * c[1] + k[3] * e[1] };
  };
  const stops = [
    { ...at(0, 0), l: 'Start' },
    { ...at(0, 0.5), l: 'Foundations' },
    { ...at(1, 0), l: 'Building' },
    { ...at(1, 0.5), l: 'Operations', above: true },
    { ...at(1, 1), l: 'Leadership' },
  ];
  return (
    <svg viewBox="0 0 400 150" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="pathg" x1="0" x2="1">
          <stop offset="0" stopColor="#60a5fa" />
          <stop offset="1" stopColor={CYAN} />
        </linearGradient>
      </defs>
      <path d={d} stroke="#ffffff" strokeOpacity={0.15} strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d={d} stroke="url(#pathg)" strokeWidth={4} fill="none" strokeLinecap="round" pathLength={100} strokeDasharray={`${Math.max(2, pct)} 100`} />
      <path d={d} stroke="#fff" strokeOpacity={0.5} strokeWidth={1.5} fill="none" strokeDasharray="2 10">
        <animate attributeName="stroke-dashoffset" from="24" to="0" dur="1.2s" repeatCount="indefinite" />
      </path>
      {stops.map((s) => (
        <g key={s.l}>
          <circle cx={s.x} cy={s.y} r={5} fill={NAVY} stroke="#93c5fd" strokeWidth={2} />
          <text x={s.x} y={'above' in s ? s.y - 11 : s.y + 20} textAnchor={s.x > 360 ? 'end' : s.x < 40 ? 'start' : 'middle'} fontSize={11} fill="#dbeafe" fontWeight={600}>{s.l}</text>
        </g>
      ))}
      <circle r={7} fill={CYAN}>
        <animateMotion dur="1.6s" fill="freeze" keyPoints={`0;${Math.min(1, Math.max(0, pct / 100))}`} keyTimes="0;1" calcMode="linear" path={d} />
        <animate attributeName="r" values="6;9;6" dur="1.8s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
}

type Motif = 'tokens' | 'context' | 'json' | 'rag' | 'agent' | 'mcp' | 'workflow' | 'eval' | 'shield' | 'cost' | 'train' | 'blueprint' | 'chat' | 'code' | 'router' | 'team' | 'teach' | 'rocket' | 'os';

export const CHAPTER_MOTIF: Record<string, Motif> = {
  a1: 'tokens', a2: 'context', a3: 'json', a4: 'rag', a5: 'agent', a6: 'mcp', a7: 'workflow', a8: 'eval', a9: 'shield', a10: 'cost', a11: 'train', a12: 'blueprint',
  b1: 'chat', b2: 'chat', b3: 'chat', b4: 'chat', b5: 'code', b6: 'router', c1: 'team', c2: 'teach', c3: 'rocket', c4: 'os',
  d1: 'context', d2: 'tokens', d3: 'chat', d4: 'blueprint', d5: 'rag', d6: 'workflow', d7: 'eval', d8: 'shield', d9: 'code',
};

const S = { stroke: '#fff', strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

/** 48 px animated glyph per chapter. */
const TAG: Record<string, string> = { b1: 'C', b2: 'GPT', b3: 'G', b4: '365' };

export function ChapterGlyph({ id, title }: { id: string; title?: string }) {
  const m = CHAPTER_MOTIF[id] ?? 'tokens';
  const label = TAG[id];
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0 rounded-xl bg-gradient-to-br from-[#040b1f] via-brand-700 to-sky-500 p-1.5 shadow-[0_8px_18px_-8px_rgba(37,99,235,.9)]" role="img" aria-label={title ?? m}>
      {m === 'tokens' && [8, 17, 26, 35].map((x, i) => <rect key={x} x={x} y={18} width={7} height={12} rx={2} fill="#fff"><animate attributeName="opacity" values="0.25;1;0.25" dur="1.6s" begin={`${i * 0.2}s`} repeatCount="indefinite" /></rect>)}
      {m === 'context' && [30, 23, 16].map((y, i) => <rect key={y} x={10} y={y} width={28} height={6} rx={2} fill="#fff" fillOpacity={0.4 + i * 0.25}><animate attributeName="x" values="10;13;10" dur="2.4s" begin={`${i * 0.3}s`} repeatCount="indefinite" /></rect>)}
      {m === 'json' && <><path d="M18 12 Q12 12 12 18 V21 Q12 24 9 24 Q12 24 12 27 V30 Q12 36 18 36" {...S} /><path d="M30 12 Q36 12 36 18 V21 Q36 24 39 24 Q36 24 36 27 V30 Q36 36 30 36" {...S} /><circle cx={24} cy={24} r={3} fill={CYAN}><animate attributeName="r" values="2;4;2" dur="1.4s" repeatCount="indefinite" /></circle></>}
      {m === 'rag' && <><rect x={9} y={10} width={18} height={24} rx={2} {...S} /><path d="M13 17h10M13 22h10M13 27h6" {...S} strokeWidth={1.5} /><g><circle cx={31} cy={30} r={6} {...S} /><path d="M35 34l5 5" {...S} /><animateTransform attributeName="transform" type="translate" values="0 0;-4 -6;0 0" dur="2.2s" repeatCount="indefinite" /></g></>}
      {m === 'agent' && <><path d="M24 10 A14 14 0 1 1 10 24" {...S} /><path d="M10 18 V24 H16" {...S} /><circle r={3} fill={CYAN}><animateMotion dur="2s" repeatCount="indefinite" path="M24 10 A14 14 0 1 1 10 24 A14 14 0 0 1 24 10" /></circle></>}
      {m === 'mcp' && <><g><path d="M10 24 H18 M18 18 V30 M18 18 H22 V30 H18" {...S} /><animateTransform attributeName="transform" type="translate" values="0 0;3 0;0 0" dur="1.6s" repeatCount="indefinite" /></g><g><path d="M38 24 H30 M30 18 V30 M30 18 H26 V30 H30 M26 21 H23 M26 27 H23" {...S} /><animateTransform attributeName="transform" type="translate" values="0 0;-3 0;0 0" dur="1.6s" repeatCount="indefinite" /></g></>}
      {m === 'workflow' && <><path d="M8 24 H40" {...S} strokeDasharray="3 3" />{[12, 24, 36].map((x) => <rect key={x} x={x - 4} y={20} width={8} height={8} rx={2} fill="#fff" fillOpacity={0.85} />)}<circle r={2.5} fill={CYAN}><animateMotion dur="1.8s" repeatCount="indefinite" path="M6 24 H42" /></circle></>}
      {m === 'eval' && <><path d="M10 32 A14 14 0 0 1 38 32" {...S} /><line x1={24} y1={32} x2={24} y2={20} {...S} stroke={CYAN}><animateTransform attributeName="transform" type="rotate" values="-60 24 32;50 24 32;-60 24 32" dur="2.8s" repeatCount="indefinite" /></line><circle cx={24} cy={32} r={2} fill="#fff" /></>}
      {m === 'shield' && <><path d="M24 8 L37 13 V24 C37 32 31 37 24 40 C17 37 11 32 11 24 V13 Z" {...S} /><path d="M18 24 l4 4 l8 -9" {...S} stroke={CYAN} strokeDasharray="20" strokeDashoffset="20"><animate attributeName="stroke-dashoffset" values="20;0;0;20" dur="2.4s" repeatCount="indefinite" /></path></>}
      {m === 'cost' && <><circle cx={24} cy={24} r={13} {...S} /><text x={24} y={29} textAnchor="middle" fontSize={14} fill="#fff" fontWeight={700}>$</text><circle cx={24} cy={24} r={13} {...S} stroke={CYAN} strokeDasharray="20 62"><animateTransform attributeName="transform" type="rotate" from="0 24 24" to="360 24 24" dur="3s" repeatCount="indefinite" /></circle></>}
      {m === 'train' && <><path d="M9 12 V38 H40" {...S} strokeWidth={1.5} /><path d="M12 14 C18 30, 24 33, 38 35" {...S} stroke={CYAN} strokeDasharray="40" strokeDashoffset="40"><animate attributeName="stroke-dashoffset" values="40;0;0" dur="2.6s" repeatCount="indefinite" /></path></>}
      {m === 'blueprint' && <><rect x={10} y={10} width={28} height={28} rx={2} {...S} strokeWidth={1.5} /><path d="M10 22 H38 M22 10 V38" {...S} strokeWidth={1} strokeOpacity={0.6} /><circle cx={22} cy={22} r={4} fill={CYAN}><animate attributeName="r" values="3;6;3" dur="2s" repeatCount="indefinite" /></circle></>}
      {m === 'chat' && <><path d="M10 14 H32 V28 H18 L12 33 V28 H10 Z" {...S} /><g><path d="M22 22 H38 V34 H36 V38 L31 34 H22 Z" fill="#fff" fillOpacity={0.9} /><animateTransform attributeName="transform" type="translate" values="0 3;0 0;0 3" dur="2.2s" repeatCount="indefinite" /></g>{label && <text x={30} y={31} textAnchor="middle" fontSize={7} fill={NAVY} fontWeight={800}>{label}</text>}</>}
      {m === 'code' && <><path d="M15 17 L9 24 L15 31 M33 17 L39 24 L33 31" {...S} /><rect x={21} y={20} width={2.5} height={9} fill={CYAN}><animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite" /></rect></>}
      {m === 'router' && <><path d="M8 24 H20 M20 24 L32 14 M20 24 L32 24 M20 24 L32 34" {...S} />{[14, 24, 34].map((y) => <circle key={y} cx={36} cy={y} r={3} fill="#fff" />)}<circle r={2.5} fill={CYAN}><animateMotion dur="2.4s" repeatCount="indefinite" path="M8 24 H20 L32 14" /></circle></>}
      {m === 'team' && [[24, 15], [14, 30], [34, 30]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={4} fill="#fff" /><path d={`M${x - 6} ${y + 10} Q${x} ${y + 3} ${x + 6} ${y + 10}`} {...S} /><animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="1.8s" begin={`${i * 0.3}s`} repeatCount="indefinite" /></g>)}
      {m === 'teach' && <><rect x={8} y={10} width={32} height={20} rx={2} {...S} /><path d="M24 30 V38 M18 38 H30" {...S} /><path d="M13 24 L19 18 L24 22 L33 14" {...S} stroke={CYAN} strokeDasharray="30" strokeDashoffset="30"><animate attributeName="stroke-dashoffset" values="30;0;0" dur="2.4s" repeatCount="indefinite" /></path></>}
      {m === 'rocket' && <g><path d="M24 8 C31 14 31 26 28 32 H20 C17 26 17 14 24 8 Z" {...S} /><circle cx={24} cy={19} r={3} fill="#fff" /><path d="M21 34 L24 41 L27 34" fill={CYAN}><animate attributeName="opacity" values="1;0.3;1" dur="0.5s" repeatCount="indefinite" /></path><animateTransform attributeName="transform" type="translate" values="0 2;0 -2;0 2" dur="1.6s" repeatCount="indefinite" /></g>}
      {m === 'os' && <>{[0, 1, 2, 3].map((i) => <rect key={i} x={12 + (i % 2) * 14} y={12 + Math.floor(i / 2) * 14} width={10} height={10} rx={2} fill="#fff"><animate attributeName="fill-opacity" values="0.3;1;0.3" dur="2s" begin={`${i * 0.4}s`} repeatCount="indefinite" /></rect>)}</>}
    </svg>
  );
}
