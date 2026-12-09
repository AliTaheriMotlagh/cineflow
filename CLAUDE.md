# CineFlow — notes for AI coding sessions

React 19 + Vite 8 + TypeScript 7 + Tailwind v4 + Zustand (persisted to localStorage). No backend.

## Layout (read only what you need)
- `src/domain/` — pure, fully unit-tested logic. Start here for any behaviour change.
  - `budget.ts` (estimateBudget, summarize, CSV), `currency.ts` (rates, Toman = Rial/10), `regions.ts` (cost index, days off, permits)
  - `screenplay.ts` (Fountain + Persian parser), `schedule.ts` (autoSchedule, phaseTimeline, Jalali formatting)
  - `casting.ts`, `progress.ts` (checklists, next step, quiz), `markdown.ts` (escape-first renderer)
  - `ai/client.ts` (Anthropic SDK, lazy-loaded, streaming, caching, fallbacks), `ai/prompts.ts` (system prompt, compact project context, quick actions)
- `src/data/` — content: `pipeline.ts` (5 phases / 33 steps, bilingual), `roles.ts`, `tools.ts`, `resources.ts` (+ glossary, quizzes). `data.test.ts` checks cross-references.
- `src/store/` — `projects.ts` (all project mutations), `settings.ts`, `ui.ts`.
- `src/i18n/index.ts` — EN/FA dictionaries; `useT()` gives `t`, `p` (bilingual pick), `dir`.
- `src/pages/*` one file per route (lazy-loaded in `App.tsx`); `src/components/ui.tsx` primitives, `form.tsx` fields (NumberField/MoneyField accept Persian digits; DateField is Jalali in fa).
- Persian content overlays: `src/data/fa/*` + `src/data/localize.ts` (stepText, roleText, toolDesc…). Extra UI strings: `src/i18n/extra.ts`, `src/i18n/studio.ts`.
- Media (sketches/photos) live in IndexedDB (`src/lib/idb.ts`); projects store only keys. Store schema v2 + `migrateProjects`.
- Live rates: `domain/rates.ts` (api.tgju.org, CORS-open). OpenRouter: `domain/ai/client.ts` (fetch + SSE).

## Commands
- `npm test` (unit + integration + BDD, ~3s) · `npm run typecheck` · `npm run test:e2e` (uses local Chrome; `PW_CHANNEL=chromium` for bundled)

## Conventions
- New UI strings go in BOTH `en` and `fa` dictionaries (a test enforces parity).
- Step/role/tool ids must exist across data files (tested).
- Effects must use block bodies — never `useEffect(() => fn())` (Chrome's scrollTo returns a Promise).
- `.field` lives in `@layer components` so width utilities override it.
- Never let React own the className of an element a library mutates (Leaflet map div) — wrap it.
- e2e `snap()` asserts no horizontal overflow; flex children holding tabs need `min-w-0`.
