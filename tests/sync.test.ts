import { beforeEach, describe, expect, it } from 'vitest';
import { merge3 } from '../src/lib/merge';
import { runSync, type Base, type PushItem, type Remote, type RemoteRow } from '../src/lib/sync';
import { importAll, readKey, removeKey, writeKey } from '../src/lib/store';

/** In-memory stand-in for the sync_items table and the sync_push function. */
class Cloud implements Remote {
  rows = new Map<string, RemoteRow>();
  rev = 0;
  pushes = 0;
  beforePush?: () => void;
  async pull(after: number) { return structuredClone([...this.rows.values()].filter((r) => r.rev > after).sort((a, b) => a.rev - b.rev)); }
  async push(items: PushItem[]) {
    this.pushes++;
    const hook = this.beforePush;
    this.beforePush = undefined;
    hook?.();
    return items.map((i) => {
      const cur = this.rows.get(i.key)?.rev ?? 0;
      if (cur !== i.base_rev) return { key: i.key, rev: cur, ok: false };
      this.put(i.key, i.value, i.deleted);
      return { key: i.key, rev: this.rev, ok: true };
    });
  }
  put(key: string, value: unknown, deleted = false) { this.rows.set(key, { key, value: structuredClone(value), deleted, rev: ++this.rev }); }
}

/** A device is its localStorage plus its saved base; switching swaps localStorage. */
class Device {
  data: Record<string, string> = {};
  base: Base = { rev: 0, items: {} };
  use() { localStorage.clear(); for (const [k, v] of Object.entries(this.data)) localStorage.setItem(k, v); }
  save() { this.data = Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)!])); }
  async sync(c: Cloud, edit?: () => void) {
    this.use();
    edit?.();
    await runSync(c, structuredClone(this.base), async (b) => { this.base = structuredClone(b); });
    this.save();
  }
}

describe('cloud sync', () => {
  let cloud: Cloud, phone: Device, laptop: Device;
  beforeEach(() => { localStorage.clear(); cloud = new Cloud(); phone = new Device(); laptop = new Device(); });

  it('carries progress to a new device', async () => {
    await phone.sync(cloud, () => writeKey('quiz', { a1: { best: 4, last: 4, attempts: 1, total: 5 } }));
    await laptop.sync(cloud);
    expect(readKey('quiz', {})).toEqual({ a1: { best: 4, last: 4, attempts: 1, total: 5 } });
  });
  it('keeps both devices\' work when each studied offline', async () => {
    await phone.sync(cloud, () => writeKey('status', { a1: 'done' }));
    await laptop.sync(cloud);
    await phone.sync(cloud, () => writeKey('status', { a1: 'done', a2: 'done' }));
    await laptop.sync(cloud, () => writeKey('status', { a1: 'done', a3: 'doing' }));
    expect(readKey('status', {})).toEqual({ a1: 'done', a2: 'done', a3: 'doing' });
    await phone.sync(cloud);
    expect(readKey('status', {})).toEqual({ a1: 'done', a2: 'done', a3: 'doing' });
  });
  it('retries when another device wrote between pull and push', async () => {
    await phone.sync(cloud, () => writeKey('labs', { x: { done: false, notes: 'one' } }));
    cloud.beforePush = () => cloud.put('labs', { x: { done: false, notes: 'one' }, y: { done: true, notes: '' } });
    await phone.sync(cloud, () => writeKey('labs', { x: { done: true, notes: 'one' } }));
    expect(cloud.rows.get('labs')!.value).toEqual({ x: { done: true, notes: 'one' }, y: { done: true, notes: '' } });
  });
  it('spreads deletions and does not bring deleted things back', async () => {
    await phone.sync(cloud, () => { writeKey('w:sim:t', 3); writeKey('highlights', [{ id: 'h1', note: '' }, { id: 'h2', note: '' }]); });
    await laptop.sync(cloud);
    await phone.sync(cloud, () => { removeKey('w:sim:t'); writeKey('highlights', [{ id: 'h2', note: '' }]); });
    await laptop.sync(cloud);
    expect(localStorage.getItem('aimh:w:sim:t')).toBeNull();
    expect(readKey('highlights', [])).toEqual([{ id: 'h2', note: '' }]);
  });
  it('never sends the Gemini key or screen preferences, and never overwrites them', async () => {
    await phone.sync(cloud, () => writeKey('settings', { geminiKey: 'AIza-secret', theme: 'dark', learnerName: 'A' }));
    expect(JSON.stringify([...cloud.rows.values()])).not.toMatch(/AIza|theme/);
    await laptop.sync(cloud, () => writeKey('settings', { geminiKey: 'other', theme: 'light', learnerName: '' }));
    expect(readKey('settings', {})).toEqual({ geminiKey: 'other', theme: 'light', learnerName: 'A' });
    await phone.sync(cloud);
    expect(readKey('settings', {})).toEqual({ geminiKey: 'AIza-secret', theme: 'dark', learnerName: 'A' });
  });
  it('sends nothing when nothing changed, and leaves caches alone', async () => {
    await phone.sync(cloud, () => { writeKey('activity', ['2026-01-01']); writeKey('news-cache', { items: [] }); });
    const n = cloud.pushes;
    await phone.sync(cloud);
    expect(cloud.pushes).toBe(n);
    expect(cloud.rows.has('news-cache')).toBe(false);
  });
  it('importing an old backup adds to newer progress instead of replacing it', () => {
    writeKey('quiz', { a1: { best: 5, attempts: 3 }, a2: { best: 2, attempts: 1 } });
    writeKey('activity', ['2026-02-02']);
    importAll(JSON.stringify({ app: 'ai-mastery-hub', data: { quiz: { a1: { best: 3, attempts: 1 }, b1: { best: 1, attempts: 1 } }, activity: ['2026-01-01'] } }), true);
    expect(readKey('quiz', {})).toEqual({ a1: { best: 5, attempts: 3 }, a2: { best: 2, attempts: 1 }, b1: { best: 1, attempts: 1 } });
    expect(readKey('activity', [])).toEqual(['2026-01-01', '2026-02-02']);
  });
});

describe('merge3', () => {
  it('keeps both versions of a slide note written on two devices', () => {
    expect(merge3({ 'a1:en:3': 'x' }, { 'a1:en:3': 'x phone' }, { 'a1:en:3': 'x laptop' }, ['slide-notes'])).toEqual({ 'a1:en:3': 'x phone\n\nx laptop' });
  });
  it('keeps both versions of a note edited on two devices', () => {
    expect(merge3({ x: { notes: 'a' } }, { x: { notes: 'a phone' } }, { x: { notes: 'a laptop' } }, ['labs'])).toEqual({ x: { notes: 'a phone\n\na laptop' } });
  });
  it('takes the newer reading position but the furthest point read', () => {
    expect(merge3({ a1: { max: 0.1, pos: 1, at: '2026-01-01' } }, { a1: { max: 0.9, pos: 9, at: '2026-01-02' } }, { a1: { max: 0.5, pos: 5, at: '2026-01-03' } }, ['reading'])).toEqual({ a1: { max: 0.9, pos: 5, at: '2026-01-03' } });
  });
  it('an edit survives a deletion on the other side', () => {
    expect(merge3({ a: 1 }, {}, { a: 2 }, ['predictions'])).toEqual({ a: 2 });
  });
});
