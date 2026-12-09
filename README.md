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
| **Découpage** | Shot table per scene (size, angle, movement, lens, seconds, dialogue, sound) with scene length, CSV/print, a draggable **blocking diagram** (camera, actors, lights, props, walls) with animated movement playback, a visual shot-size guide and an animated camera-movement library. |
| **Storyboard** | Sketch pad (pen, marker, eraser, line/box/arrow, colours, undo/redo, thirds grid, photo or location background), uploads, frames from découpage, animatic playback, print. |
| **Moodboard** | Drag-and-drop references with automatic colour-palette extraction, colour swatches, notes, tags, lightbox. |
| **Gear Lab** | Visual selection & comparison: cameras (sensor sizes to scale, dynamic range, low light…), lens framing simulator A/B with background blur, microphone polar patterns, light colour temperature × white balance × lighting ratio on a face. Adds rentals to your budget. |
| **Locations** | OpenStreetMap + satellite map (auto-fallback to Sentinel-2 where Esri is blocked), pins with permit status, photos, sunrise/sunset, linked script locations, sketch storyboard frames on location photos, Street View / Neshan links. |
| **Editing room** | Import videos (never uploaded), mark in/out, circle takes, build a sequence, play it, export **CMX3600 EDL** for Resolve/Premiere; subtitle editor with live preview, reading-speed warnings and **SRT** import/export (Persian supported). |
| **Department desks** | A workspace per role — director (scene intentions), cinematographer, editor, costume designer (costume plot by character × scene), production designer (sets, props, palettes), sound, producer, AD, actor. |
| **Calculators** | Depth of field, data storage, timecode, shutter angle, aspect ratio/letterbox, sunrise/sunset & golden hour for Iranian and world cities. |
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

Settings → choose a provider:
- **Anthropic** — paste an API key; choose Opus 5.5 (best), Sonnet 5.5 or Haiku 5.5 (cheapest).
- **OpenRouter** — paste an OpenRouter key; browse 300+ models (filter to free ones) or use `openrouter/auto`.

Keys are stored only in your browser. If an API is unreachable from your network, set its **Base URL** to a gateway/proxy you trust.

## Exchange rates

Rates are fetched live from **tgju.org** (free market, Rial) on startup (at most every 6 h) or with **Settings → Update now**. Manual edits are respected and stop auto-updates.

## Persian

Every screen, lesson, checklist, role guide, tool description, glossary term and quiz is translated; dates use the Solar Hijri calendar with a Jalali date picker; numbers accept Persian digits and are grouped with separators.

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

## Hosting & offline

Deployed on Vercel (`vercel.json` has SPA rewrites and security headers). The app is an installable PWA and works offline after the first visit (AI and map tiles need a connection).

## Stack
React 19, TypeScript 7, Vite 8, Tailwind CSS v4, Zustand, Motion, Lucide, Leaflet, `@anthropic-ai/sdk`, IndexedDB (media), Vitest, Testing Library, vitest-cucumber, Playwright. Fonts are self-hosted (Inter, Fraunces, Vazirmatn) so nothing depends on Google Fonts.

*Cost figures are planning estimates — always replace them with real quotes.*
