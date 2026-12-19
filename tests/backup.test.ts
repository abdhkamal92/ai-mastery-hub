import { beforeEach, describe, expect, it } from 'vitest';
import { exportAll, importAll, readKey, writeKey } from '../src/lib/store';

describe('backup', () => {
  beforeEach(() => localStorage.clear());
  it('never exports the Gemini API key', () => {
    writeKey('settings', { geminiKey: 'AIza-secret', hoursPerWeek: 7, theme: 'dark' });
    writeKey('quiz', { a1: { best: 3 } });
    const json = exportAll();
    expect(json).not.toContain('AIza-secret');
    expect(json).not.toContain('geminiKey');
    expect(JSON.parse(json).data.settings.hoursPerWeek).toBe(7);
  });
  it('imports preferences but keeps this device key', () => {
    writeKey('settings', { geminiKey: 'mine', hoursPerWeek: 5 });
    importAll(JSON.stringify({ app: 'ai-mastery-hub', data: { settings: { geminiKey: 'theirs', hoursPerWeek: 8 }, notes: ['x'] } }));
    expect(readKey<Record<string, unknown>>('settings', {})).toMatchObject({ geminiKey: 'mine', hoursPerWeek: 8 });
    expect(readKey('notes', [])).toEqual(['x']);
  });
});
