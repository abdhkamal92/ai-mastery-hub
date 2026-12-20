import { useMemo, type DragEvent } from 'react';
import { useWidgetState } from './widgetState';
import { motion, Reorder } from 'framer-motion';
import { Code, Frame, Stat } from './ui';
import { toJsonSchema, validate, type Field, type FieldType } from '../lib/schema';
import { analyse, NODE_INFO, type NodeKind } from '../lib/workflow';

const PALETTE: FieldType[] = ['string', 'number', 'boolean', 'enum', 'string[]'];

export function SchemaBuilder() {
  const [fields, setFields] = useWidgetState<Field[]>('fields', [
    { name: 'part_number', type: 'string', required: true, description: 'Exact part number as printed' },
    { name: 'max_data_rate_gbps', type: 'number', required: true, description: '' },
    { name: 'package', type: 'enum', required: false, description: '', options: ['BGA', 'QFN', 'WLCSP'] },
  ]);
  const [sample, setSample] = useWidgetState('sample', '{\n  "part_number": "TX-112G-A3",\n  "max_data_rate_gbps": "112",\n  "package": "BGA"\n}');
  const schema = useMemo(() => toJsonSchema(fields), [fields]);
  let errs: string[];
  try { errs = validate(fields, JSON.parse(sample)); } catch { errs = ['Sample is not valid JSON']; }
  const add = (t: FieldType) => setFields([...fields, { name: `field_${fields.length + 1}`, type: t, required: false, description: '', options: t === 'enum' ? ['A', 'B'] : undefined }]);
  const onDrop = (e: DragEvent) => { e.preventDefault(); const t = e.dataTransfer.getData('text/plain') as FieldType; if (PALETTE.includes(t)) add(t); };
  return (
    <Frame title="Structured-output schema builder" kind="Drag-and-drop builder" note="Drag a type into the schema (or tap it). The sample on the right is a typical model output: the string &quot;112&quot; where a number was required is exactly the error structured outputs prevent.">
      <div className="mb-3 flex flex-wrap gap-2">
        {PALETTE.map((t) => (
          <button key={t} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', t)} onClick={() => add(t)} className="chip cursor-grab !px-3 !py-1 ring-1 ring-slate-300 dark:ring-slate-600">+ {t}</button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div onDragOver={(e) => e.preventDefault()} onDrop={onDrop} className="min-h-40 space-y-2 rounded-xl border-2 border-dashed border-slate-300 p-2 dark:border-slate-700">
          <Reorder.Group axis="y" values={fields} onReorder={setFields} className="list-none space-y-2">
            {fields.map((f, i) => (
              <Reorder.Item key={f.name + i} value={f} className="rounded-lg bg-slate-50 p-2 text-xs dark:bg-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="cursor-grab text-slate-400" aria-hidden>⋮⋮</span>
                  <input aria-label="Field name" className="input !w-36 !py-1 font-mono text-xs" value={f.name} onChange={(e) => setFields(fields.map((x, j) => (j === i ? { ...x, name: e.target.value.replace(/\W/g, '_') } : x)))} />
                  <span className="chip">{f.type}</span>
                  <label className="flex items-center gap-1"><input type="checkbox" checked={f.required} onChange={(e) => setFields(fields.map((x, j) => (j === i ? { ...x, required: e.target.checked } : x)))} />required</label>
                  <button aria-label={`Remove ${f.name}`} className="ml-auto text-rose-600" onClick={() => setFields(fields.filter((_, j) => j !== i))}>✕</button>
                </div>
                {f.type === 'enum' && (
                  <input aria-label="Enum options" className="input mt-1 !py-1 text-xs" value={(f.options ?? []).join(', ')} onChange={(e) => setFields(fields.map((x, j) => (j === i ? { ...x, options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) } : x)))} />
                )}
              </Reorder.Item>
            ))}
          </Reorder.Group>
          {!fields.length && <p className="p-6 text-center text-xs text-slate-500">Drop field types here</p>}
        </div>
        <div className="space-y-2">
          <Code code={JSON.stringify(schema, null, 2)} />
          <label className="label" htmlFor="sb-sample">Model output to validate</label>
          <textarea id="sb-sample" className="input h-28 font-mono text-xs" value={sample} onChange={(e) => setSample(e.target.value)} />
          <div className={`rounded-lg p-2 text-xs ${errs.length ? 'bg-rose-50 text-rose-800 dark:bg-rose-500/10 dark:text-rose-200' : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200'}`} aria-live="polite">
            {errs.length ? errs.map((e) => <div key={e}>✕ {e}</div>) : '✓ Valid against the schema'}
          </div>
        </div>
      </div>
    </Frame>
  );
}

const KINDS = Object.keys(NODE_INFO) as NodeKind[];
let uid = 0;

export function WorkflowBuilder() {
  const [nodes, setNodes] = useWidgetState<{ id: number; kind: NodeKind }[]>('nodes', 
    (['trigger', 'llm', 'tool', 'llm', 'action', 'output'] as NodeKind[]).map((kind) => ({ id: uid++, kind })),
  );
  const a = analyse(nodes.map((n) => n.kind));
  const add = (k: NodeKind) => setNodes([...nodes, { id: uid++, kind: k }]);
  return (
    <Frame title="Workflow or agent? Build it and see" kind="Drag-and-drop builder" note="Relative cost: 1 = one LLM call. Agent loop assumes about 6 calls. Latency in seconds, excluding human wait time. Illustrative weights to compare designs, not to quote.">
      <div className="mb-3 flex flex-wrap gap-1.5">
        {KINDS.map((k) => (
          <button key={k} title={NODE_INFO[k].desc} onClick={() => add(k)} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', k)} className="chip cursor-grab !px-3 !py-1 ring-1 ring-slate-300 dark:ring-slate-600">+ {NODE_INFO[k].label}</button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const k = e.dataTransfer.getData('text/plain') as NodeKind; if (KINDS.includes(k)) add(k); }} className="rounded-xl border-2 border-dashed border-slate-300 p-2 dark:border-slate-700">
          <Reorder.Group axis="y" values={nodes} onReorder={setNodes} className="list-none space-y-1.5">
            {nodes.map((n, i) => (
              <Reorder.Item key={n.id} value={n}>
                <motion.div layout className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${n.kind === 'action' ? 'bg-rose-50 dark:bg-rose-500/10' : n.kind === 'loop' ? 'bg-brand-50 dark:bg-brand-600/20' : n.kind === 'human' ? 'bg-amber-50 dark:bg-amber-500/10' : 'bg-slate-50 dark:bg-slate-800'}`}>
                  <span className="cursor-grab text-slate-400" aria-hidden>⋮⋮</span>
                  <span className="font-mono text-slate-500">{i + 1}</span>
                  <span className="font-semibold">{NODE_INFO[n.kind].label}</span>
                  <span className="hidden text-slate-500 sm:inline">{NODE_INFO[n.kind].desc}</span>
                  <button aria-label={`Remove step ${i + 1}`} className="ml-auto text-rose-600" onClick={() => setNodes(nodes.filter((x) => x.id !== n.id))}>✕</button>
                </motion.div>
              </Reorder.Item>
            ))}
          </Reorder.Group>
        </div>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Design type" value={a.kind} />
            <Stat label="LLM calls / run" value={String(a.llmCalls)} />
            <Stat label="Relative cost" value={`${a.relCost}×`} />
            <Stat label="Machine latency" value={`~${a.autoLatency} s`} />
          </div>
          <div className="space-y-1" aria-live="polite">
            {a.warnings.length ? a.warnings.map((w) => <div key={w} className="rounded-lg bg-amber-50 p-2 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">⚠ {w}</div>) : <div className="rounded-lg bg-emerald-50 p-2 text-xs text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">✓ No structural warnings</div>}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">Rule of thumb: use the simplest design that works. If you can write the steps down in advance, build a workflow. Reach for an agent loop only when the path genuinely depends on what is found along the way.</p>
        </div>
      </div>
    </Frame>
  );
}
