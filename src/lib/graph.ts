/** Layered layout for a small DAG: depth = longest path from a root; order within a layer by parent barycenter. */
export function layered(prereqs: Record<string, string[]>, order: string[]): { layers: string[][]; depth: Record<string, number> } {
  const depth: Record<string, number> = {};
  const visit = (id: string, stack: Set<string>): number => {
    if (depth[id] !== undefined) return depth[id];
    if (stack.has(id)) throw new Error(`Cycle at ${id}`);
    stack.add(id);
    const ps = prereqs[id] ?? [];
    const d = ps.length ? Math.max(...ps.map((p) => visit(p, stack))) + 1 : 0;
    stack.delete(id);
    depth[id] = d;
    return d;
  };
  order.forEach((id) => visit(id, new Set()));
  const layers: string[][] = [];
  for (const id of order) (layers[depth[id]] ??= []).push(id);
  const pos: Record<string, number> = {};
  layers.forEach((layer, li) => {
    if (li > 0) {
      const bc = (id: string) => {
        const ps = prereqs[id] ?? [];
        return ps.length ? ps.reduce((a, p) => a + (pos[p] ?? 0), 0) / ps.length : 0;
      };
      layer.sort((a, b) => bc(a) - bc(b) || order.indexOf(a) - order.indexOf(b));
    }
    layer.forEach((id, i) => {
      pos[id] = layer.length === 1 ? 0.5 : i / (layer.length - 1);
    });
  });
  return { layers, depth };
}

/** A chapter is ready when every prerequisite is at least half mastered (or marked done). */
export function isReady(id: string, prereqs: Record<string, string[]>, mastered: (id: string) => boolean): boolean {
  return (prereqs[id] ?? []).every(mastered);
}
