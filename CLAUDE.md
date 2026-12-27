# AI Mastery Hub — notes for coding agents

- Stack: React 19 + TS + Vite 8, Tailwind 4 (custom classes are `@utility` in `src/styles/index.css`), Framer Motion, R3F/drei, KaTeX, pdf.js, Capacitor 9.
- Commands: `npm test`, `npm run typecheck`, `npm run build`. Keep all three green.
- Content lives in `src/content/` (typed `Chapter` objects). `tests/content.test.ts` enforces integrity: valid quiz answers, existing interactives, all 10 interactivity types used, as-of dates on Track B.
- Every module has a slide deck: source `src/content/slides/<id>.deck`, built files in `public/slides/`. After changing a deck, or a chapter title or its sources, run `node scripts/slides/build.mjs <id>` and commit the result (`scripts/slides/README.md`).
- New interactive: add component in `src/interactives/`, register in `registry.tsx` with its type number (1-10), add the id to `InteractiveId` in `src/content/types.ts`.
- Pure logic goes in `src/lib/` with a unit test.
- Never invent platform facts or prices. Track B facts carry `asOf` and official source links.
- Do not use drei `<Html>`: its per-label React roots crash React 19 on unmount. Use `LabelProjector` + `LabelLayer` in `src/interactives/three.tsx`.
- Effects must use block bodies (`useEffect(() => { ... })`); `tests/effects.test.ts` enforces it.
- Uses HashRouter and `base: './'` so the build works on GitHub Pages and in the Android WebView.
- Hosted version: `docs/web-deploy.md`. `npm run build:web` also builds the sign-in page. `middleware.ts` keeps every file private to the owner; anything new under `public/` is private automatically. Do not add paths to its `PUBLIC` list.
- User data goes through `src/lib/store.ts` so `src/lib/sync.ts` can sync it. Merge rules are in `src/lib/merge.ts`; a new free-text or counter field may need a line there. Keep device-only keys in `LOCAL_ONLY`.
- This repository must stay private: the narration voice is licensed for non-commercial use only.
