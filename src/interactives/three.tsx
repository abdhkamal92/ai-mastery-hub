import { Canvas, useFrame, type CanvasProps } from '@react-three/fiber';
import { useWidgetState } from './widgetState';
import { Line, OrbitControls, PerformanceMonitor } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Vector3 } from 'three';
import { Frame, Slider } from './ui';
import { cosine } from '../lib/rag';

/**
 * Canvas that only renders while on screen and the app is visible, and lowers its pixel ratio
 * when the device can't keep up (adaptive quality for mid-range phones).
 */
function Scene({ children, ...props }: CanvasProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [shown, setShown] = useState(() => typeof document === 'undefined' || document.visibilityState === 'visible');
  const max = typeof window === 'undefined' ? 1.5 : Math.min(1.75, window.devicePixelRatio || 1);
  const [dpr, setDpr] = useState(max);
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setOnScreen(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin: '120px' });
    io.observe(el);
    const vis = () => setShown(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', vis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);
  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas {...props} dpr={dpr} frameloop={onScreen && shown ? 'always' : 'never'}>
        <PerformanceMonitor onIncline={() => setDpr(max)} onDecline={() => setDpr(1)} onFallback={() => setDpr(1)} flipflops={3} />
        {children}
      </Canvas>
    </div>
  );
}

/**
 * 3D labels as a plain DOM overlay, positioned every frame from the camera projection.
 * drei <Html> mounts a separate React root per label; with React 19 those roots unmount
 * synchronously mid-render, which crashed the app when leaving a 3D chapter.
 */
type Anchor = { key: string; pos: [number, number, number]; align?: 'center' | 'right' };

function LabelProjector({ anchors, els, scaleAt }: { anchors: Anchor[]; els: RefObject<Map<string, HTMLDivElement>>; scaleAt: number }) {
  const v = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size }) => {
    for (const a of anchors) {
      const el = els.current.get(a.key);
      if (!el) continue;
      v.set(...a.pos);
      const dist = camera.position.distanceTo(v);
      v.project(camera);
      if (v.z > 1) { el.style.visibility = 'hidden'; continue; }
      const x = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      const k = Math.min(1.3, Math.max(0.75, scaleAt / dist));
      const shift = a.align === 'center' ? 'translate(-50%,-50%)' : 'translate(6px,-50%)';
      el.style.visibility = 'visible';
      el.style.transform = `translate(${x}px,${y}px) ${shift} scale(${k})`;
      el.style.transformOrigin = a.align === 'center' ? 'center' : 'left center';
    }
  });
  return null;
}

function LabelLayer({ items, els }: { items: { key: string; node: ReactNode }[]; els: RefObject<Map<string, HTMLDivElement>> }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {items.map((it) => (
        <div
          key={it.key}
          ref={(el) => { if (el) els.current.set(it.key, el); else els.current.delete(it.key); }}
          className="absolute left-0 top-0 whitespace-nowrap"
          style={{ visibility: 'hidden' }}
        >
          {it.node}
        </div>
      ))}
    </div>
  );
}

type P = { w: string; g: number; v: [number, number, number] };
const GROUPS = [
  { name: 'Signal integrity', color: '#4f46e5', c: [3.2, 1.6, 0.4], words: ['jitter', 'eye diagram', 'crosstalk', 'equaliser', 'insertion loss', 'CTLE'] },
  { name: 'Hardware security', color: '#e11d48', c: [-3.2, 1.8, 1], words: ['PUF', 'side channel', 'tamper', 'entropy', 'key storage'] },
  { name: 'LLM systems', color: '#0891b2', c: [0.3, -2.8, 2.2], words: ['RAG', 'embedding', 'agent', 'prompt', 'tool call', 'context window'] },
  { name: 'Finance', color: '#16a34a', c: [-2.6, -1.8, -2.8], words: ['gold', 'inflation', 'dividend', 'currency'] },
  { name: 'Teaching', color: '#d97706', c: [2.8, -0.6, -3.2], words: ['lecture', 'exam', 'syllabus', 'student'] },
];

function points(): P[] {
  const out: P[] = [];
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 1.8;
  GROUPS.forEach((g, gi) => g.words.forEach((w) => out.push({ w, g: gi, v: [g.c[0] + r(), g.c[1] + r(), g.c[2] + r()] })));
  return out;
}

export function Embedding3D() {
  const pts = useMemo(points, []);
  const [q, setQ] = useWidgetState('q', 'jitter');
  const qp = pts.find((p) => p.w === q)!;
  const els = useRef(new Map<string, HTMLDivElement>());
  const near = pts
    .filter((p) => p.w !== q)
    .map((p) => ({ p, s: cosine(qp.v, p.v) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 3);
  return (
    <Frame title="Embedding space you can rotate" kind="3D model" note="Hand-placed 3D points to build intuition. Real embeddings have hundreds to thousands of dimensions; similarity is cosine of the angle between vectors from the origin.">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <label htmlFor="emb-q" className="text-xs font-medium">Query word</label>
        <select id="emb-q" className="input !w-48 !py-1" value={q} onChange={(e) => setQ(e.target.value)}>
          {pts.map((p) => <option key={p.w}>{p.w}</option>)}
        </select>
        <span className="text-xs text-slate-500">Drag to rotate, pinch or scroll to zoom.</span>
      </div>
      <div className="relative h-80 overflow-hidden rounded-xl bg-slate-950">
        <Scene camera={{ position: [4.8, 3, 6.2], fov: 55 }}>
          <ambientLight intensity={0.8} />
          <LabelProjector anchors={pts.map((p) => ({ key: p.w, pos: p.v }))} els={els} scaleAt={7} />
          <axesHelper args={[4]} />
          {pts.map((p) => (
            <mesh key={p.w} position={p.v}>
              <sphereGeometry args={[p.w === q ? 0.16 : 0.09, 16, 16]} />
              <meshBasicMaterial color={GROUPS[p.g].color} />
            </mesh>
          ))}
          {near.map((n) => <Line key={n.p.w} points={[qp.v, n.p.v]} color="#fbbf24" lineWidth={2} />)}
          <Line points={[[0, 0, 0], qp.v]} color="#ffffff" lineWidth={1} dashed dashSize={0.1} gapSize={0.08} />
          <OrbitControls enablePan={false} autoRotate autoRotateSpeed={0.6} />
        </Scene>
        <LabelLayer
          els={els}
          items={pts.map((p) => ({
            key: p.w,
            node: <span className={p.w === q ? 'text-[13px] font-bold text-white' : near.some((n) => n.p.w === p.w) ? 'text-[11px] font-semibold text-amber-300' : 'text-[9px] text-slate-400'}>{p.w}</span>,
          }))}
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-2 text-xs">
        <span className="font-semibold">Nearest by cosine:</span>
        {near.map((n) => <span key={n.p.w} className="chip">{n.p.w} · {n.s.toFixed(2)}</span>)}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
        {GROUPS.map((g) => <span key={g.name} className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color }} />{g.name}</span>)}
      </div>
    </Frame>
  );
}

const LAYERS = [
  { key: 'host', label: 'Host app', sub: 'Claude Desktop, IDE, your app', color: '#4f46e5', y: 0, w: 4.2, d: 2.6, info: 'The application the user runs. It owns the model connection, shows approvals, and decides which servers to trust.' },
  { key: 'client', label: 'MCP client', sub: 'one per server connection', color: '#6366f1', y: 1, w: 3.4, d: 2.0, info: 'Lives inside the host. Speaks JSON-RPC to exactly one server, negotiates capabilities, relays tool calls.' },
  { key: 'transport', label: 'Transport', sub: 'stdio (local) or Streamable HTTP (remote)', color: '#0891b2', y: 2, w: 3.0, d: 1.6, info: 'stdio for local processes; Streamable HTTP for remote servers, with OAuth-based authorisation for protected ones.' },
  { key: 'server', label: 'MCP server', sub: 'wraps a system: DB, Drive, GitHub…', color: '#16a34a', y: 3, w: 3.4, d: 2.0, info: 'A small program exposing a system through tools, resources and prompts. It runs with its own credentials: least privilege matters here.' },
];
const PRIMS = [
  { label: 'Tools', x: -1.5, color: '#f59e0b', info: 'Actions the model can invoke (model-controlled). Example: create_issue, run_query.' },
  { label: 'Resources', x: 0, color: '#ec4899', info: 'Read-only data the host can attach as context (application-controlled). Example: a file, a table.' },
  { label: 'Prompts', x: 1.5, color: '#8b5cf6', info: 'Reusable templates the user picks (user-controlled). Example: "summarise this PR".' },
];

export function Mcp3D() {
  const [gap, setGap] = useWidgetState('gap', 1.2);
  const [sel, setSel] = useWidgetState<string>('sel', 'host');
  const els = useRef(new Map<string, HTMLDivElement>());
  const primY = 3 * gap + 0.55 + gap * 0.3;
  const anchors: Anchor[] = [
    ...LAYERS.map((l) => ({ key: l.key, pos: [l.w / 2 + 0.25, l.y * gap, 0] as [number, number, number] })),
    ...PRIMS.map((p) => ({ key: p.label, pos: [p.x, primY + 0.5, 0] as [number, number, number], align: 'center' as const })),
  ];
  const info = [...LAYERS, ...PRIMS.map((p) => ({ key: p.label, label: p.label, info: p.info }))].find((l) => l.key === sel);
  return (
    <Frame title="MCP architecture, exploded" kind="3D model" note="Tap a layer for its role. Layering follows the Model Context Protocol specification (modelcontextprotocol.io).">
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="relative h-80 overflow-hidden rounded-xl bg-slate-950">
          <Scene camera={{ position: [6.5, 5, 8], fov: 45 }}>
            <ambientLight intensity={0.7} />
            <LabelProjector anchors={anchors} els={els} scaleAt={11} />
            <directionalLight position={[5, 10, 5]} intensity={0.8} />
            {LAYERS.map((l) => (
              <mesh key={l.key} position={[0, l.y * gap, 0]} onClick={(e) => { e.stopPropagation(); setSel(l.key); }}>
                <boxGeometry args={[l.w, 0.3, l.d]} />
                <meshStandardMaterial color={l.color} transparent opacity={sel === l.key ? 0.95 : 0.6} />
              </mesh>
            ))}
            {PRIMS.map((p) => (
              <mesh key={p.label} position={[p.x, primY, 0]} onClick={(e) => { e.stopPropagation(); setSel(p.label); }}>
                <boxGeometry args={[0.8, 0.5, 0.8]} />
                <meshStandardMaterial color={p.color} transparent opacity={sel === p.label ? 1 : 0.75} />
              </mesh>
            ))}
            <OrbitControls enablePan={false} target={[0, 2.2, 0]} />
          </Scene>
          <LabelLayer
            els={els}
            items={[
              ...LAYERS.map((l) => ({ key: l.key, node: <span className="text-xs font-semibold text-white">{l.label}</span> })),
              ...PRIMS.map((p) => ({ key: p.label, node: <span className="text-[11px] text-white">{p.label}</span> })),
            ]}
          />
        </div>
        <div className="space-y-3">
          <Slider label="Explode" value={gap} min={0.45} max={2} step={0.05} onChange={setGap} fmt={(v) => v.toFixed(2)} />
          <div className="flex flex-wrap gap-1.5">
            {[...LAYERS.map((l) => l.key), ...PRIMS.map((p) => p.label)].map((k) => (
              <button key={k} onClick={() => setSel(k)} className={`chip ${sel === k ? '!bg-brand-600 !text-white' : ''}`}>{LAYERS.find((l) => l.key === k)?.label ?? k}</button>
            ))}
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60" aria-live="polite">
            <div className="font-semibold">{info?.label}</div>
            <p className="mt-1 text-slate-700 dark:text-slate-300">{info?.info}</p>
          </div>
        </div>
      </div>
    </Frame>
  );
}

const MEM = [
  { key: 'ctx', label: 'Context window', life: 0, color: '#38bdf8', info: 'Tokens in this one call. The desk: everything the model can see right now, cleared after the call.' },
  { key: 'hist', label: 'Conversation history', life: 1, color: '#60a5fa', info: 'Earlier turns, stored by the app and re-sent (or summarised by compaction) on every call. Lives for one conversation.' },
  { key: 'state', label: 'Session state', life: 2, color: '#818cf8', info: 'Structured variables: current task, files touched, run IDs. Lives for one session.' },
  { key: 'scratch', label: 'Scratchpad / progress file', life: 3, color: '#a78bfa', info: 'Notes the agent writes to itself (progress.md). Survives compaction, lives for the task.' },
  { key: 'persist', label: 'Persistent memory', life: 4, color: '#c084fc', info: 'Facts saved across sessions in files or a database, re-inserted when relevant. CLAUDE.md, saved memories, project instructions.' },
  { key: 'kb', label: 'Knowledge store (RAG)', life: 5, color: '#2dd4bf', info: 'A searchable document index, managed separately and retrieved per question (Chapter A4).' },
  { key: 'weights', label: 'Model weights', life: 6, color: '#f59e0b', info: 'What the model learned in training. Changes only with a new model or fine-tuning; chatting never updates it.' },
];
const LIFETIMES = ['one call', 'one conversation', 'one session', 'one task', 'across sessions', 'managed separately', 'until a new model'];

function Ring({ r, y, color, alive, selected, onSelect }: { r: number; y: number; color: string; alive: boolean; selected: boolean; onSelect: () => void }) {
  const ref = useRef<import('three').Mesh>(null);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.z += dt * (0.15 + 0.6 / (r + 0.5)); });
  return (
    <mesh ref={ref} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} onClick={(e) => { e.stopPropagation(); onSelect(); }}>
      <torusGeometry args={[r, selected ? 0.09 : 0.055, 12, 96]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={alive ? (selected ? 1.4 : 0.7) : 0.05} transparent opacity={alive ? 0.95 : 0.18} />
    </mesh>
  );
}

export function Memory3D() {
  const [t, setT] = useWidgetState('t', 0);
  const [sel, setSel] = useWidgetState('sel', 'ctx');
  const els = useRef(new Map<string, HTMLDivElement>());
  const geo = MEM.map((m, i) => ({ ...m, r: 0.6 + i * 0.42, y: i * 0.32 - 1 }));
  const info = MEM.find((m) => m.key === sel)!;
  return (
    <Frame title="Where an AI system's memory really lives" kind="3D model" note="Memory kinds and lifetimes follow the crash course's Module 4 table. An application remembers without retraining by writing text somewhere and putting it back into the context later: that is the whole mechanism.">
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="relative h-80 overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_center,#0b1e4a_0%,#020617_70%)]">
          <Scene camera={{ position: [0, 3.2, 6.4], fov: 50 }}>
            <ambientLight intensity={0.5} />
            <pointLight position={[0, 4, 3]} intensity={30} color="#93c5fd" />
            <LabelProjector anchors={geo.map((g) => ({ key: g.key, pos: [g.r + 0.12, g.y, 0] as [number, number, number] }))} els={els} scaleAt={7} />
            {geo.map((g) => <Ring key={g.key} r={g.r} y={g.y} color={g.color} alive={g.life >= t} selected={sel === g.key} onSelect={() => setSel(g.key)} />)}
            <mesh position={[0, -1, 0]}>
              <sphereGeometry args={[0.28, 24, 24]} />
              <meshStandardMaterial color="#e0f2fe" emissive="#7dd3fc" emissiveIntensity={1.2} />
            </mesh>
            <OrbitControls enablePan={false} autoRotate autoRotateSpeed={0.4} target={[0, 0, 0]} />
          </Scene>
          <LabelLayer els={els} items={geo.map((g) => ({ key: g.key, node: <span className={`text-[11px] font-semibold ${g.life >= t ? 'text-white' : 'text-slate-500 line-through'}`}>{g.label}</span> }))} />
        </div>
        <div className="space-y-3">
          <Slider label="Time passes" value={t} min={0} max={6} onChange={setT} fmt={(v) => `after ${LIFETIMES[v]}`} />
          <p className="text-xs text-slate-600 dark:text-slate-400">Drag the slider: rings that dim have been forgotten by then. Only what is written outside the model survives.</p>
          <div className="flex flex-wrap gap-1.5">{MEM.map((m) => <button key={m.key} onClick={() => setSel(m.key)} className={`chip ${sel === m.key ? '!bg-brand-600 !text-white' : ''}`}>{m.label}</button>)}</div>
          <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60" aria-live="polite">
            <div className="flex items-center gap-2 font-semibold"><span className="h-3 w-3 rounded-full" style={{ background: info.color }} />{info.label}</div>
            <div className="text-xs text-slate-500">Lifetime: {LIFETIMES[info.life]}</div>
            <p className="mt-1 text-slate-700 dark:text-slate-300">{info.info}</p>
          </div>
        </div>
      </div>
    </Frame>
  );
}
