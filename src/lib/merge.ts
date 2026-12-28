/**
 * Three-way merge for synced data. `base` is the value both sides last agreed on; pass undefined when there is none.
 * Rules: a change on one side wins over no change on the other. When both sides changed the same thing,
 * records merge field by field, lists merge by item, and nothing a person wrote is dropped.
 */
type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Equality that ignores property order (Postgres jsonb does not keep it). */
export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (isObj(a) && isObj(b)) {
    const ka = Object.keys(a).filter((k) => a[k] !== undefined);
    const kb = Object.keys(b).filter((k) => b[k] !== undefined);
    return ka.length === kb.length && ka.every((k) => k in b && same(a[k], b[k]));
  }
  return false;
}

/** Counters and best scores only ever grow, so the larger one is right. */
const GROWS = new Set(['max', 'best', 'attempts', 'right', 'wrong', 'tries']);
/** Free text a person typed: when both sides changed it, keep both. */
const PROSE = new Set(['note', 'notes']);
/** Top-level keys whose values are free text keyed by place (the reader's notes per slide). */
const PROSE_MAPS = new Set(['slide-notes']);
/** Top-level keys that are plain lists of unique strings. */
const STRING_SETS = new Set(['activity', 'news-saved']);

const idOf = (v: unknown): string | undefined => {
  if (!isObj(v)) return undefined;
  const id = v.id ?? v.qid ?? v.link;
  return typeof id === 'string' ? id : undefined;
};

function mergeRecord(base: Obj | undefined, local: Obj, remote: Obj, path: string[]): Obj {
  // A dated record is one event: take the newer one whole, then keep the best numbers and all notes.
  const la = local.at;
  const ra = remote.at;
  const dated = typeof la === typeof ra && (typeof la === 'string' || typeof la === 'number') && la !== ra;
  const winner = dated ? ((la as string) > (ra as string) ? local : remote) : undefined;
  const out: Obj = {};
  for (const k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const m = winner && !GROWS.has(k) && !PROSE.has(k) ? winner[k] : merge3(base?.[k], local[k], remote[k], [...path, k]);
    if (m !== undefined) out[k] = m;
  }
  return out;
}

function mergeList(base: unknown[], local: unknown[], remote: unknown[], key: (v: unknown) => string, path: string[]): unknown[] {
  const b = new Map(base.map((v) => [key(v), v]));
  const l = new Map(local.map((v) => [key(v), v]));
  const r = new Map(remote.map((v) => [key(v), v]));
  const out: unknown[] = [];
  for (const [id, lv] of l) {
    const m = merge3(b.get(id), lv, r.get(id), [...path, id]);
    if (m !== undefined) out.push(m);
  }
  for (const [id, rv] of r) {
    if (l.has(id)) continue;
    const m = merge3(b.get(id), undefined, rv, [...path, id]);
    if (m !== undefined) out.push(m);
  }
  return out;
}

/** `path[0]` is the storage key. Undefined means "not there" for any of the three values. */
export function merge3(base: unknown, local: unknown, remote: unknown, path: string[]): unknown {
  if (same(local, remote)) return local;
  if (same(local, base)) return remote;
  if (same(remote, base)) return local;
  // One side deleted it and the other edited it: the edit survives.
  if (local === undefined) return remote;
  if (remote === undefined) return local;

  const field = path[path.length - 1];
  if (isObj(local) && isObj(remote)) return mergeRecord(isObj(base) ? base : undefined, local, remote, path);
  if (Array.isArray(local) && Array.isArray(remote)) {
    const b = Array.isArray(base) ? base : [];
    if (path.length === 1 && STRING_SETS.has(field)) return (mergeList(b, local, remote, String, path) as string[]).sort();
    if ([...local, ...remote].length > 0 && [...local, ...remote].every((v) => idOf(v) !== undefined)) return mergeList(b, local, remote, (v) => idOf(v)!, path);
    return local;
  }
  if (typeof local === 'number' && typeof remote === 'number' && (GROWS.has(field) || path[0] === 'activity-log')) return Math.max(local, remote);
  if (typeof local === 'string' && typeof remote === 'string' && (PROSE.has(field) || (path.length === 2 && PROSE_MAPS.has(path[0])))) {
    if (local.includes(remote)) return local;
    if (remote.includes(local)) return remote;
    return `${local}\n\n${remote}`;
  }
  return local;
}
