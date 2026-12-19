# AI Mastery Hub — notes for coding agents

- Stack: React 19 + TS + Vite 8, Tailwind 4 (custom classes are `@utility` in `src/styles/index.css`), Framer Motion, R3F/drei, KaTeX, pdf.js, Capacitor 9.
- Commands: `npm test`, `npm run typecheck`, `npm run build`. Keep all three green.
- Content lives in `src/content/` (typed `Chapter` objects). `tests/content.test.ts` enforces integrity: valid quiz answers, existing interactives, all 10 interactivity types used, as-of dates on Track B.
- New interactive: add component in `src/interactives/`, register in `registry.tsx` with its type number (1-10), add the id to `InteractiveId` in `src/content/types.ts`.
- Pure logic goes in `src/lib/` with a unit test.
- Never invent platform facts or prices. Track B facts carry `asOf` and official source links.
- drei `<Html>`: keep the `HtmlWarmup` first child in each Canvas (React 19 first-Html render bug).
- Uses HashRouter and `base: './'` so the build works on GitHub Pages and in the Android WebView.
