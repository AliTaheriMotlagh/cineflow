# 🎬 CineFlow — the complete filmmaking studio

Plan, shoot and finish your film, step by step — in **English or Persian (فارسی, right-to-left)**, for **Iran and anywhere in the world**.

| Area | What you get |
|---|---|
| **Film Pipeline** | 5 phases → 33 visual steps (Development → Distribution). Each step teaches *why*, *how* (numbered), pro tips, Iran-specific notes, who does it, recommended tools, a tickable checklist, notes and a phase quiz. The dashboard always shows your **next step**. |
| **Budget** | One-click estimate by format, shoot days, crew size and country (cost index for Iran, US, UK, EU, Canada, Australia, India, Türkiye, UAE). Line-item editor, contingency/insurance, actual-vs-plan tracking, donut + category charts, currency conversion (Toman/Rial with editable free-market rate), CSV export. |
| **Schedule** | Project timeline per phase (Jalali dates in Persian), auto-scheduled shooting days from your script (groups by location and day/night, respects days off such as Friday in Iran), industry-coloured stripboard, printable **call sheets**. |
| **Script & Shots** | Fountain screenplay editor with Persian scene headings (داخلی/خارجی) and `@Name` cues, instant breakdown (scenes, page eighths, characters, locations), shot list with CSV export. |
| **Casting & Crew** | Roles (import characters from script), talent pool, automatic fit scoring, audition board (applied → cast), casting-call generator, crew contacts, where to find actors in Iran and worldwide. |
| **Academy** | 26 film roles — director, DP, gaffer, editor, colorist, 1st AD, producer… responsibilities, skills, tools, career path and a practice exercise; track what you've learned. |
| **Tools & Gear** | ~100 tools and gear tiers; filter by stage, free/open-source and **Iran-friendly** (no international payment needed). |
| **Learn & Festivals** | Books, free courses/channels, Iranian & international festivals, funds, schools, communities, glossary. |
| **AI Studio** | Claude as a producer/film-school mentor in every section (quick actions like "Review my budget", "Suggest a shot list", "Write a casting call"), aware of your project. |

Everything is stored **locally in your browser** — works offline; export/import JSON backups from Settings.

## Install & run

```bash
npm install
npm run dev          # http://localhost:5173
npm run build && npm run preview   # production build
```

> If `npm install` fails with an `EACCES` cache error, run `npm install --cache ./.npm-cache` (your global npm cache has root-owned files).

## AI setup (optional)

Settings → paste an Anthropic API key (stored only in your browser). Choose Opus 5.5 (best), Sonnet 5.5 or Haiku 5.5 (cheapest).
If `api.anthropic.com` is unreachable from your network, set **Base URL** to a gateway/proxy you trust.

**Token efficiency built in:** quick actions use low effort and capped output; project context is sent as a ~100-token digest instead of raw data; chats keep the last 12 turns; repeated context is prompt-cached; the SDK is lazy-loaded only when AI is used.

## Tests (TDD · integration · BDD · e2e)

```bash
npm test                 # everything below except e2e (~3s)
npm run test:unit        # domain logic, data integrity, AI client (mocked)
npm run test:integration # React Testing Library on real routes
npm run test:bdd         # Gherkin features in tests/bdd/features
npm run test:coverage    # coverage for src/domain + src/store
npm run test:e2e         # Playwright, desktop + mobile, uses your installed Chrome
```

`PW_CHANNEL=chromium npm run test:e2e` uses Playwright's bundled browser instead (`npx playwright install chromium` first; that download may be geo-blocked).

## Stack
React 19, TypeScript 7, Vite 8, Tailwind CSS v4, Zustand, Motion, Lucide, `@anthropic-ai/sdk`, Vitest, Testing Library, vitest-cucumber, Playwright. Fonts are self-hosted (Inter, Fraunces, Vazirmatn) so nothing depends on Google Fonts.

*Cost figures are planning estimates — always replace them with real quotes.*
