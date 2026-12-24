import { clamp01, easeInOut, easeOut, type ArtName } from '../../lib/mg';

/**
 * Line-art illustrations for the motion-graphics lessons. Strokes draw on (pathLength trick), then
 * idle motion keeps them alive. Pure functions of the scene clock `t` and the global clock.
 */

export const ART_NAMES: ArtName[] = ['neural', 'gears', 'robot', 'docs', 'window', 'chat', 'shield', 'chart', 'cloud', 'team', 'rocket', 'funnel', 'scale', 'terminal', 'pipeline'];

interface P { t: number; clock: number; beat: number }

const C = { line: '#bae6fd', accent: '#22d3ee', blue: '#3b82f6', soft: 'rgba(125,211,252,.35)', warn: '#fbbf24', good: '#34d399' };

/** A stroke that draws on between `at` and `at + d` seconds. */
function D({ d, t, at = 0, dur = 0.9, w = 2.2, c = C.line, fill = 'none', o = 1 }: { d: string; t: number; at?: number; dur?: number; w?: number; c?: string; fill?: string; o?: number }) {
  const p = easeInOut(clamp01((t - at) / dur));
  return <path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} stroke={c} strokeWidth={w} fill={fill} fillOpacity={p * 0.9} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;
}
const fadeIn = (t: number, at: number, d = 0.5) => easeOut(clamp01((t - at) / d));

function Neural({ t, clock }: P) {
  const layers = [3, 5, 5, 2];
  const pts = layers.map((n, li) => Array.from({ length: n }, (_, i) => ({ x: 60 + li * 95, y: 150 + (i - (n - 1) / 2) * 46 })));
  const edges: [number, number, number, number][] = [];
  pts.forEach((L, li) => { if (li < pts.length - 1) L.forEach((a) => pts[li + 1].forEach((b) => edges.push([a.x, a.y, b.x, b.y]))); });
  return (
    <g>
      {edges.map((e, i) => <D key={i} d={`M${e[0]} ${e[1]}L${e[2]} ${e[3]}`} t={t} at={0.2 + (e[0] - 60) / 95 * 0.35} dur={0.6} w={0.8} c={C.soft} />)}
      {edges.filter((_, i) => i % 4 === 0).map((e, i) => {
        const f = (clock * 0.7 + i * 0.13) % 1;
        return t > 1.4 ? <circle key={`p${i}`} cx={e[0] + (e[2] - e[0]) * f} cy={e[1] + (e[3] - e[1]) * f} r={2.2} fill={C.accent} opacity={0.9} /> : null;
      })}
      {pts.flat().map((p, i) => <circle key={`n${i}`} cx={p.x} cy={p.y} r={9 * fadeIn(t, 0.1 + i * 0.05)} fill="#0b2466" stroke={C.line} strokeWidth={2} />)}
    </g>
  );
}

function gearPath(cx: number, cy: number, r: number, teeth: number) {
  let d = '';
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i / (teeth * 2)) * Math.PI * 2, a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 ? r : r + 9;
    d += `${i ? 'L' : 'M'}${cx + Math.cos(a0) * rr} ${cy + Math.sin(a0) * rr}L${cx + Math.cos(a1) * rr} ${cy + Math.sin(a1) * rr}`;
  }
  return d + 'Z';
}
function Gears({ t, clock }: P) {
  const a = clock * 30;
  return (
    <g>
      <g transform={`rotate(${a} 150 150)`}><D d={gearPath(150, 150, 62, 12)} t={t} w={2.4} /><circle cx={150} cy={150} r={18 * fadeIn(t, 0.6)} fill="none" stroke={C.accent} strokeWidth={3} /></g>
      <g transform={`rotate(${-a * 1.55} 262 112)`}><D d={gearPath(262, 112, 38, 8)} t={t} at={0.3} w={2.4} c={C.accent} /><circle cx={262} cy={112} r={11 * fadeIn(t, 0.8)} fill="none" stroke={C.line} strokeWidth={2.5} /></g>
      <D d="M70 250h260" t={t} at={0.6} w={1.4} c={C.soft} />
      {[0, 1, 2].map((i) => <rect key={i} x={((clock * 40 + i * 90) % 280) + 60} y={232} width={26} height={16} rx={3} fill="#1e3a8a" stroke={C.line} strokeWidth={1.5} opacity={fadeIn(t, 1)} />)}
    </g>
  );
}

function Robot({ t, clock }: P) {
  const blink = Math.sin(clock * 2.2) > 0.97 ? 0.2 : 1;
  const bob = Math.sin(clock * 1.6) * 4;
  return (
    <g transform={`translate(0 ${bob})`}>
      <D d="M140 110h120a18 18 0 0 1 18 18v80a18 18 0 0 1-18 18H140a18 18 0 0 1-18-18v-80a18 18 0 0 1 18-18z" t={t} w={2.6} fill="#0b2466" />
      <D d="M200 110V78" t={t} at={0.5} w={2.4} />
      <circle cx={200} cy={72} r={8 * fadeIn(t, 0.8)} fill={C.accent} opacity={0.6 + 0.4 * Math.sin(clock * 4)} />
      <ellipse cx={170} cy={158} rx={12} ry={12 * blink * fadeIn(t, 0.7)} fill={C.accent} />
      <ellipse cx={230} cy={158} rx={12} ry={12 * blink * fadeIn(t, 0.7)} fill={C.accent} />
      <D d="M172 196q28 16 56 0" t={t} at={0.9} w={2.4} />
      {[0, 1, 2, 3].map((i) => {
        const a = clock * 0.8 + (i * Math.PI) / 2;
        const x = 200 + Math.cos(a) * 150, y = 168 + Math.sin(a) * 70;
        return <g key={i} opacity={fadeIn(t, 1.1 + i * 0.15)}><circle cx={x} cy={y} r={15} fill="#0b2466" stroke={C.line} strokeWidth={1.8} /><path d={['M-6 0h12M0-6v12', 'M-6-4h12v8h-12z', 'M-5 5l10-10M-5-5l3 3', 'M-6 3l4-6 4 4 4-6'][i]} transform={`translate(${x} ${y})`} stroke={C.accent} strokeWidth={2} fill="none" strokeLinecap="round" /></g>;
      })}
    </g>
  );
}

function Docs({ t, clock }: P) {
  const sweep = 90 + ((clock * 50) % 200);
  return (
    <g>
      {[2, 1, 0].map((k) => (
        <g key={k} transform={`translate(${k * 22} ${-k * 18})`}>
          <D d="M110 80h110l40 40v130H110z" t={t} at={k * 0.2} w={2.2} fill="#0b2466" />
          {[0, 1, 2, 3, 4].map((i) => <D key={i} d={`M130 ${140 + i * 20}h${i % 2 ? 80 : 110}`} t={t} at={0.6 + k * 0.1 + i * 0.08} w={2} c={C.soft} />)}
        </g>
      ))}
      <g transform={`translate(${sweep} ${150 + Math.sin(clock * 1.5) * 20})`} opacity={fadeIn(t, 1.2)}>
        <circle r={30} fill="rgba(34,211,238,.12)" stroke={C.accent} strokeWidth={3} />
        <path d="M22 22l26 26" stroke={C.accent} strokeWidth={6} strokeLinecap="round" />
      </g>
    </g>
  );
}

function Win({ t, clock, beat }: P) {
  const fills = [C.blue, '#6366f1', '#0ea5e9', '#14b8a6', C.accent];
  const n = Math.min(5, 1 + beat * 2);
  return (
    <g>
      <D d="M70 60h260a14 14 0 0 1 14 14v170a14 14 0 0 1-14 14H70a14 14 0 0 1-14-14V74a14 14 0 0 1 14-14z" t={t} w={2.6} />
      <D d="M56 92h288" t={t} at={0.4} w={1.6} c={C.soft} />
      {[0, 1, 2].map((i) => <circle key={i} cx={78 + i * 16} cy={76} r={4 * fadeIn(t, 0.5)} fill={[C.warn, C.good, C.accent][i]} />)}
      {fills.slice(0, n).map((f, i) => {
        const v = fadeIn(t, 0.7 + i * 0.25, 0.6);
        return <rect key={i} x={74} y={232 - (i + 1) * 28 * v + 0} width={252} height={24 * v} rx={5} fill={f} opacity={0.55 + 0.15 * Math.sin(clock * 2 + i)} />;
      })}
    </g>
  );
}

function Chat({ t, clock }: P) {
  return (
    <g>
      <D d="M70 70h170a16 16 0 0 1 16 16v50a16 16 0 0 1-16 16H120l-30 24v-24H70a16 16 0 0 1-16-16V86a16 16 0 0 1 16-16z" t={t} w={2.4} fill="#0b2466" />
      {[0, 1].map((i) => <D key={i} d={`M80 ${100 + i * 22}h${i ? 110 : 150}`} t={t} at={0.6 + i * 0.15} w={3} c={C.soft} />)}
      <D d="M330 160H160a16 16 0 0 0-16 16v50a16 16 0 0 0 16 16h120l30 24v-24h20a16 16 0 0 0 16-16v-50a16 16 0 0 0-16-16z" t={t} at={0.8} w={2.4} c={C.accent} fill="#0b2a7a" />
      {[0, 1, 2].map((i) => <circle key={i} cx={220 + i * 26} cy={201} r={7 * fadeIn(t, 1.4)} fill={C.line} opacity={0.3 + 0.7 * Math.abs(Math.sin(clock * 4 + i * 0.8))} />)}
    </g>
  );
}

function Shield({ t, clock }: P) {
  const scan = 70 + ((clock * 60) % 170);
  return (
    <g>
      <defs><clipPath id="artShieldClip"><path d="M200 50l110 40v70c0 60-45 105-110 130C135 265 90 220 90 160V90z" /></clipPath></defs>
      <D d="M200 50l110 40v70c0 60-45 105-110 130C135 265 90 220 90 160V90z" t={t} w={2.8} fill="#0b2466" />
      <g clipPath="url(#artShieldClip)" opacity={fadeIn(t, 1)}><rect x={80} y={scan} width={240} height={6} fill={C.accent} opacity={0.45} /></g>
      <D d="M172 160v-22a28 28 0 0 1 56 0v22" t={t} at={0.6} w={3} c={C.accent} />
      <D d="M160 160h80v56h-80z" t={t} at={0.8} w={3} c={C.accent} />
      <circle cx={200} cy={186} r={7 * fadeIn(t, 1.2)} fill={C.accent} />
    </g>
  );
}

function Chart({ t, clock }: P) {
  const pts = [[70, 230], [120, 200], [170, 214], [220, 160], [270, 140], [320, 90]];
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join('');
  return (
    <g>
      <D d="M60 50v200h290" t={t} w={2} c={C.soft} />
      {[0, 1, 2, 3].map((i) => <D key={i} d={`M60 ${90 + i * 40}h290`} t={t} at={0.2 + i * 0.05} w={0.8} c="rgba(125,211,252,.15)" />)}
      <D d={d} t={t} at={0.5} dur={1.4} w={3.4} c={C.accent} />
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={(6 + (i === pts.length - 1 ? Math.sin(clock * 4) * 2 : 0)) * fadeIn(t, 0.6 + i * 0.22)} fill="#020718" stroke={C.accent} strokeWidth={3} />)}
    </g>
  );
}

function Cloud({ t, clock }: P) {
  return (
    <g>
      <D d="M120 130a40 40 0 0 1 70-30 50 50 0 0 1 95 20 34 34 0 0 1-5 68H125a30 30 0 0 1-5-58z" t={t} w={2.6} fill="#0b2466" />
      {[0, 1, 2].map((i) => <g key={i}><D d={`M150 ${220 + i * 24}h100v18H150z`} t={t} at={0.6 + i * 0.15} w={2} /><circle cx={235} cy={229 + i * 24} r={3 * fadeIn(t, 1)} fill={Math.sin(clock * 5 + i) > 0 ? C.good : C.soft} /></g>)}
      {[0, 1].map((i) => {
        const f = (clock * 0.8 + i * 0.5) % 1;
        return <circle key={`a${i}`} cx={200 + (i ? 8 : -8)} cy={i ? 188 + f * 30 : 218 - f * 30} r={4} fill={C.accent} opacity={fadeIn(t, 1.2)} />;
      })}
    </g>
  );
}

function Team({ t, clock }: P) {
  const ppl = [{ x: 110, y: 170 }, { x: 200, y: 140 }, { x: 290, y: 170 }];
  return (
    <g>
      <D d="M110 150L200 120L290 150" t={t} at={0.9} w={1.6} c={C.soft} />
      {ppl.map((p, i) => (
        <g key={i} transform={`translate(0 ${Math.sin(clock * 1.5 + i) * 3})`}>
          <D d={`M${p.x - 20} ${p.y - 30}a20 20 0 1 0 40 0a20 20 0 1 0 -40 0`} t={t} at={i * 0.2} w={2.4} c={i === 1 ? C.accent : C.line} />
          <D d={`M${p.x - 38} ${p.y + 50}a38 38 0 0 1 76 0`} t={t} at={0.3 + i * 0.2} w={2.4} c={i === 1 ? C.accent : C.line} />
        </g>
      ))}
      <circle cx={200 + Math.cos(clock) * 90} cy={135 + Math.sin(clock * 2) * 10} r={4 * fadeIn(t, 1.3)} fill={C.accent} />
    </g>
  );
}

function Rocket({ t, clock }: P) {
  const lift = fadeIn(t, 1.2, 2) * 30 + Math.sin(clock * 3) * 3;
  return (
    <g>
      <D d="M60 260q140-40 280-150" t={t} at={0.2} dur={1.2} w={1.4} c={C.soft} />
      <g transform={`translate(0 ${-lift})`}>
        <D d="M200 60c30 25 40 70 30 120h-60c-10-50 0-95 30-120z" t={t} w={2.6} fill="#0b2466" />
        <circle cx={200} cy={120} r={12 * fadeIn(t, 0.6)} fill="none" stroke={C.accent} strokeWidth={3} />
        <D d="M170 160l-22 30 26-6M230 160l22 30-26-6" t={t} at={0.5} w={2.4} />
        <path d={`M185 186q15 ${30 + Math.sin(clock * 12) * 8} 30 0`} fill={C.warn} opacity={0.85 * fadeIn(t, 0.9)} />
      </g>
    </g>
  );
}

function Funnel({ t, clock }: P) {
  return (
    <g>
      <D d="M90 70h220l-80 100v60l-60 20v-80z" t={t} w={2.6} fill="#0b2466" />
      {Array.from({ length: 12 }, (_, i) => {
        const f = (clock * 0.5 + i / 12) % 1;
        const pass = i % 4 === 0;
        const x = 110 + ((i * 37) % 180);
        const y = 30 + f * (pass ? 230 : 70);
        const cx = pass && y > 100 ? 200 + (x - 200) * Math.max(0, 1 - (y - 100) / 70) : x;
        return <circle key={i} cx={cx} cy={Math.min(y, pass ? 270 : 95)} r={5} fill={pass ? C.accent : C.soft} opacity={fadeIn(t, 0.8) * (pass ? 1 : 1 - f)} />;
      })}
    </g>
  );
}

function Scale({ t, clock }: P) {
  const tilt = Math.sin(clock * 0.9) * 8 * fadeIn(t, 1);
  return (
    <g>
      <D d="M200 70v180M150 250h100" t={t} w={2.6} />
      <g transform={`rotate(${tilt} 200 90)`}>
        <D d="M90 90h220" t={t} at={0.3} w={2.6} c={C.accent} />
        <g transform={`rotate(${-tilt} 90 90)`}><D d="M90 90l-35 70h70z" t={t} at={0.6} w={2} /><D d="M55 160a35 12 0 0 0 70 0" t={t} at={0.8} w={2} /></g>
        <g transform={`rotate(${-tilt} 310 90)`}><D d="M310 90l-35 70h70z" t={t} at={0.6} w={2} /><D d="M275 160a35 12 0 0 0 70 0" t={t} at={0.8} w={2} /></g>
      </g>
      <circle cx={200} cy={90} r={8 * fadeIn(t, 0.4)} fill={C.accent} />
    </g>
  );
}

function Terminal({ t, clock }: P) {
  const lines = ['$ run tests', '✓ 41 passed', '✗ 1 failed', '$ fix and rerun'];
  const shown = Math.floor(clamp01((t - 0.8) / 2.4) * lines.length);
  return (
    <g>
      <D d="M60 60h280a12 12 0 0 1 12 12v170a12 12 0 0 1-12 12H60a12 12 0 0 1-12-12V72a12 12 0 0 1 12-12z" t={t} w={2.6} fill="#020617" />
      <D d="M48 88h304" t={t} at={0.4} w={1.4} c={C.soft} />
      {lines.slice(0, shown).map((l, i) => <text key={i} x={70} y={122 + i * 30} fill={l.startsWith('✗') ? '#fb7185' : l.startsWith('✓') ? C.good : C.line} fontFamily="ui-monospace, monospace" fontSize={20}>{l}</text>)}
      {Math.sin(clock * 6) > 0 && <rect x={70} y={108 + shown * 30} width={11} height={18} fill={C.accent} />}
    </g>
  );
}

function Pipeline({ t, clock }: P) {
  const xs = [70, 165, 260, 340];
  return (
    <g>
      {xs.slice(0, -1).map((x, i) => <D key={i} d={`M${x + 30} 150H${xs[i + 1] - 30}`} t={t} at={0.4 + i * 0.25} w={3} c={C.soft} />)}
      {xs.map((x, i) => <D key={`b${i}`} d={`M${x - 30} 120h60v60h-60z`} t={t} at={i * 0.2} w={2.4} c={i === xs.length - 1 ? C.accent : C.line} fill="#0b2466" />)}
      {[0, 1, 2, 3, 4].map((i) => {
        const f = (clock * 0.35 + i / 5) % 1;
        return <circle key={i} cx={70 + f * 270} cy={150} r={5} fill={C.accent} opacity={fadeIn(t, 1.3)} />;
      })}
    </g>
  );
}

const ARTS: Record<ArtName, (p: P) => React.ReactElement> = {
  neural: Neural, gears: Gears, robot: Robot, docs: Docs, window: Win, chat: Chat, shield: Shield, chart: Chart,
  cloud: Cloud, team: Team, rocket: Rocket, funnel: Funnel, scale: Scale, terminal: Terminal, pipeline: Pipeline,
};

export default function Art({ name, t, clock, beat = 0, className }: { name: ArtName; t: number; clock: number; beat?: number; className?: string }) {
  const A = ARTS[name];
  return (
    <svg viewBox="0 0 400 300" className={className} aria-hidden style={{ filter: 'drop-shadow(0 0 10px rgba(34,211,238,.25))' }}>
      <A t={t} clock={clock} beat={beat} />
    </svg>
  );
}
