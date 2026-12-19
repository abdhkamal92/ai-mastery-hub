# AI Mastery Hub

An interactive learning hub for mastering **AI system architecture** (RAG, agents, tool use, MCP, evals, cost and latency) and **expert use of AI platforms** (Claude, ChatGPT, Gemini / Gemini Notebook, Microsoft 365 Copilot, coding agents). One codebase runs on the web and as an Android app.

**Live site (after first deploy):** `https://abdhkamal92.github.io/ai-mastery-hub/`

## What's inside

| Module | Status | Notes |
| --- | --- | --- |
| 22 interactive chapters (3 tracks, 12 weeks) | Done | Equations (KaTeX), worked examples, sources, a lab on your own work per chapter |
| 34 interactives covering all 10 types | Done | Animated scenarios, parameter sims, calculators, 3D models, attack sim, walkthroughs, drag-and-drop builders, data playground, prompt sandbox, decision matrices |
| Quizzes | Done | Per chapter, best score tracked |
| Flashcards + glossary | Done | 103 terms, SM-2 spaced repetition |
| Progress tracker | Done | Timeline/Gantt, milestones, next item, streak, schedule slip |
| Notes and highlights | Done | Select text in any chapter; export to Markdown |
| Document library | Done (local) | PDFs, links and text in IndexedDB on the device; categories, tags, reading status, notes |
| Global search | Done | One box (Ctrl K, or the search icon on mobile) over chapters, sections, interactives and glossary terms |
| AI tutor side panel | Done | Floating button on every page; Gemini answers with the open chapter as context. Without a key: hand-off to your subscriptions |
| Topic map + crash-course coverage | Done | "Find a topic" on Learn links memory, tokens, skills, plugins, harness, integrations etc. to the chapters that teach them |
| AI chat over documents | Done | Client-side RAG: pdf.js text → chunks → Gemini embeddings → hybrid cosine + keyword retrieval → cited answer. Without a key: keyword search + hand-off to your subscriptions |
| News feed | Done | Daily GitHub Action fetches 15 feeds (vendor blogs, releases, arXiv, Hugging Face trending papers), dedupes and tags them. Home shows the top 4 trending stories (freshness x cross-source coverage); the News tab groups vendor updates, papers, articles and releases. The Android app reads the live feed |
| Hand-off to subscriptions | Done | "Open in Claude / ChatGPT / Gemini / Copilot" on every lab and answer |
| Android APK | Done (debug build) | Built by GitHub Actions with Capacitor; sideload from the rolling `latest-apk` release |

### Deliberately not built (yet)

- **Cloud sync and multi-user.** Everything is stored on the device (localStorage + IndexedDB). Move progress between web and phone with Settings → Export/Import backup. Library files are per device. Adding Supabase (auth, Postgres + pgvector, storage, row-level security) is the planned step when you want multi-user; it was left out to keep the first release at $0 with no accounts to manage.
- **Play Store release.** Needs a Google Play developer account (one-time fee) and a signed release build.
- **AI summaries in the news feed.** Easy to add on the free Gemini key, left off to avoid free-tier rate limits in CI.

## Using your subscriptions

Consumer plans (Claude, ChatGPT, Gemini, Microsoft 365) **do not include API access**. The hub therefore:

- opens Claude with the prompt prefilled (`claude.ai/new?q=`, documented by Anthropic);
- opens ChatGPT with `?q=` (works, but community-documented only, so it may break);
- copies the prompt and opens Gemini / Copilot / Gemini Notebook (no documented prefill or public API).

In-app AI (tutor panel, document chat, indexing, sandbox "Run") uses a **free Gemini API key** you paste in Settings. On Google's unpaid tier, content sent may be used to improve Google products: do not upload employer-confidential documents.

## Costs

| Item | Cost |
| --- | --- |
| Hosting (GitHub Pages, public repo) | $0 |
| CI, news cron, APK builds (GitHub Actions, public repo) | $0 |
| Gemini API free tier | $0, with per-minute and per-day limits shown in Google AI Studio |
| Optional custom domain | about $10-15 / year |
| Optional Google Play listing | one-time developer fee |

## Setup

1. **Enable Pages:** repo Settings → Pages → Build and deployment → Source: **GitHub Actions**.
2. Merge to `main`. CI runs tests, then deploys the site.
3. **News:** runs daily at 05:17 UTC; trigger it now from Actions → News feed → Run workflow.
4. **Android:** open https://github.com/abdhkamal92/ai-mastery-hub/releases/latest/download/ai-mastery-hub.apk on your phone and install it (allow installs from unknown sources). Every push to `main` rebuilds that release. Push a tag like `v0.1.0` to publish a versioned release too.
5. **Gemini key (optional):** create one at Google AI Studio, paste it into Settings in the app. It is stored only on that device.

## Develop

```bash
npm ci
npm run dev        # http://localhost:5173
npm test           # unit tests (vitest)
npm run typecheck
npm run build
npm run news       # refresh public/news.json locally
```

Requirements: Node 22+ for the web app; Node 24+ and Java 21 for the Capacitor Android build (CI handles this).

## Architecture

- React 19 + TypeScript + Vite, Tailwind CSS 4, Framer Motion
- Three.js via React Three Fiber + drei (3D models, lazy-loaded)
- KaTeX for equations, pdf.js for PDF text extraction
- Capacitor 9 for Android; HashRouter + relative base so one build works on Pages and in the WebView
- Data: `localStorage` (progress, notes, flashcards, settings) and IndexedDB (library files, chunks, vectors)
- Content: typed chapter data in `src/content/*.ts`; interactives in `src/interactives/`; pure logic in `src/lib/` with tests in `tests/`

## Content accuracy

Platform chapters (Track B) are **dated snapshots (December 2026)** and link to official docs. Calculator prices are placeholders for the arithmetic; copy current prices from the providers' pricing pages. Simulations are labelled as simplified models where they are.
