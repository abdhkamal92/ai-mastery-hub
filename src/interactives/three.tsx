import { Canvas, useFrame } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import { useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Vector3 } from 'three';
import { Frame, Slider } from './ui';
import { cosine } from '../lib/rag';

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
  const [q, setQ] = useState('jitter');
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
        <Canvas camera={{ position: [4.8, 3, 6.2], fov: 55 }} dpr={[1, 1.75]}>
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
        </Canvas>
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
  const [gap, setGap] = useState(1.2);
  const [sel, setSel] = useState<string>('host');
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
          <Canvas camera={{ position: [6.5, 5, 8], fov: 45 }} dpr={[1, 1.75]}>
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
          </Canvas>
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
