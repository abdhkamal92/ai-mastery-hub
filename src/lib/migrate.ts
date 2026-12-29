/**
 * One-time move of saved progress from the 31 source chapters to the 16 merged modules (decided 2026-12-29).
 * A module keeps its first chapter's id, so that chapter's data needs no change; the folded-in chapters' data
 * is re-keyed onto the module, shifting block and question positions by where that chapter now starts.
 */
export interface PartLayout { id: string; blockStart: number; blocks: number; quizStart: number; quiz: number }
export interface ModuleLayout { id: string; parts: PartLayout[] }

type Store = Record<string, unknown>;
export const MIGRATION_KEY = 'migrated-modules-16';

interface QuizRec { best: number; last: number; attempts: number; total: number }
interface ReadRec { max: number; pos: number; at: string }

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function migrateToModules(store: Store, layout: ModuleLayout[]): Store {
  if (store[MIGRATION_KEY]) return store;
  const owner = new Map<string, { module: ModuleLayout; part: PartLayout }>();
  for (const m of layout) for (const p of m.parts) owner.set(p.id, { module: m, part: p });
  const absorbed = (id: string) => { const o = owner.get(id); return !!o && o.module.id !== id; };
  const remapQid = (qid: string): string => {
    const [ch, i] = qid.split(':');
    const o = owner.get(ch);
    return o && o.module.id !== ch && i !== undefined ? `${o.module.id}:${o.part.quizStart + Number(i)}` : qid;
  };
  const out: Store = { ...store };
  const multi = layout.filter((m) => m.parts.length > 1);

  if (store.status) {
    const s = { ...obj(store.status) } as Record<string, string>;
    for (const m of multi) {
      const vals = m.parts.map((p) => s[p.id] ?? 'not-started');
      const merged = vals.every((v) => v === 'done') ? 'done' : vals.some((v) => v !== 'not-started') ? 'in-progress' : undefined;
      for (const p of m.parts.slice(1)) delete s[p.id];
      if (merged) s[m.id] = merged; else delete s[m.id];
    }
    out.status = s;
  }

  if (store.quiz) {
    const q = { ...obj(store.quiz) } as Record<string, QuizRec>;
    for (const m of multi) {
      if (!m.parts.some((p) => q[p.id])) continue;
      const recs = m.parts.map((p) => q[p.id]);
      q[m.id] = {
        best: recs.reduce((a, r) => a + (r?.best ?? 0), 0),
        last: recs.reduce((a, r) => a + (r?.last ?? 0), 0),
        attempts: Math.max(...recs.map((r) => r?.attempts ?? 0)),
        total: m.parts.reduce((a, p, i) => a + (recs[i]?.total ?? p.quiz), 0),
      };
      for (const p of m.parts.slice(1)) delete q[p.id];
    }
    out.quiz = q;
  }

  if (store.reading) {
    const r = { ...obj(store.reading) } as Record<string, ReadRec>;
    for (const m of multi) {
      if (!m.parts.some((p) => r[p.id])) continue;
      const total = m.parts.reduce((a, p) => a + p.blocks, 0) || 1;
      const max = m.parts.reduce((a, p) => a + (r[p.id]?.max ?? 0) * p.blocks, 0) / total;
      const at = m.parts.map((p) => r[p.id]?.at ?? '').sort().pop() ?? '';
      r[m.id] = { max: Math.round(max * 100) / 100, pos: r[m.id]?.pos ?? 0, at };
      for (const p of m.parts.slice(1)) delete r[p.id];
    }
    out.reading = r;
  }

  if (Array.isArray(store.highlights)) {
    out.highlights = (store.highlights as { chapter: string; block?: string }[]).map((h) => {
      const o = owner.get(h.chapter);
      if (!o || o.module.id === h.chapter) return h;
      const m = /^b(\d+)$/.exec(h.block ?? '');
      return { ...h, chapter: o.module.id, block: m ? `b${o.part.blockStart + Number(m[1])}` : h.block };
    });
  }

  if (store.qstats) {
    const qs: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj(store.qstats))) qs[remapQid(k)] = v;
    out.qstats = qs;
  }

  if (Array.isArray(store.mistakes)) {
    out.mistakes = (store.mistakes as { qid: string; chapter: string }[]).map((x) => ({ ...x, qid: remapQid(x.qid), chapter: owner.get(x.chapter)?.module.id ?? x.chapter }));
  }

  for (const key of ['slides', 'video-sel']) {
    if (!store[key]) continue;
    const v = { ...obj(store[key]) };
    for (const id of Object.keys(v)) if (absorbed(id)) delete v[id];
    out[key] = v;
  }

  out[MIGRATION_KEY] = new Date().toISOString();
  return out;
}
