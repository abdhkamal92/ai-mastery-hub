import { describe, expect, it } from 'vitest';

const sources = import.meta.glob<string>('../src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true });

describe('React effects', () => {
  it('never use an expression-bodied effect (its return value becomes the cleanup)', () => {
    // Regression: useEffect(() => window.scrollTo(0, 0)) returned a Promise in new Chromium
    // and crashed the app on every bottom-tab switch.
    expect(Object.keys(sources).length).toBeGreaterThan(20);
    const bad = Object.entries(sources).flatMap(([file, text]) =>
      text
        .split('\n')
        .map((line, i) => ({ where: `${file}:${i + 1}`, line }))
        .filter(({ line }) => /use(Layout)?Effect\(\s*\(\)\s*=>\s*[^{\s]/.test(line))
        .map(({ where }) => where),
    );
    expect(bad).toEqual([]);
  });
});
