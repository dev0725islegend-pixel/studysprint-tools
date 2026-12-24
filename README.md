# StudySprint — Smart Study Planner

[![Netlify Status](https://api.netlify.com/api/v1/badges/21d14367-1329-4827-bc10-2e8e7214fa80/deploy-status)](https://app.netlify.com/projects/studysprint-iaib-2026/deploys)

**Live site:** https://studysprint-iaib-2026.netlify.app/ · **Source:** https://github.com/dev0725islegend-pixel/studysprint-tools

A local-first, competition-grade study session tracker built for **IAIB 2026 (StudySprint)**. StudySprint helps students log study sessions, understand where they spend their time, stay accountable to a weekly target, and receive honest, data-driven revision reminders — entirely in the browser, with no account or backend.

---

## Problem statement

Students need a simple, reliable way to record study sessions and turn those records into actionable insight: how much they studied over the last seven days, which subjects need attention, whether they are on track for their weekly goal, and when they have neglected a subject. The official StudySprint requirements (F1–F6) define the mandatory feature set implemented here.

## Features

### Mandatory features (F1–F6)

| ID | Feature | Implementation |
|---|---|---|
| **F1** | Add study sessions | Polished form with local date, subject, minutes and 1–5 confidence radio rating. Strict centralized validation: required fields, trimmed whitespace, valid calendar dates, no future dates, positive integer minutes (≤ 1440), integer confidence 1–5, exact-duplicate blocking and a synchronous double-submit guard. Every dependent view recalculates immediately. |
| **F2** | Persistent history | Versioned `localStorage` envelope (`studysprint:data:v2`). Newest-first ordering, full session details, empty states, corrupt-JSON recovery, per-record sanitization that preserves valid records, and safe handling of blocked/unavailable storage. |
| **F3** | Edit and delete | Inline edit modal with full validation on every field; per-record delete with an explicit confirmation dialog and Cancel option. Dashboard, charts, alerts and progress indicators update immediately. |
| **F4** | Search and filtering | Case-insensitive partial subject search, exact subject dropdown, inclusive local date range, combined filters, clear-all action, accurate result counts, filtered total time, invalid-range warning and dedicated empty-result states. |
| **F5** | Dashboard and goals | Total study hours over the rolling last 7 days, study time per subject, subject distribution donut chart, weakest subject by average confidence, editable weekly study-hours target, goal progress bar, exact remaining hours, overachievement reporting, daily bar chart, average confidence, streak and week-over-week comparison. |
| **F6** | Smart alerts | Subject-revision alerts calculated from each subject's most recent actual study date (triggered after 2+ days without study), plus a weekly-goal alert reporting exact remaining time, goal completion or overachievement. No fabricated or stale alerts. |

### Additional features

- **Study streak** (consecutive days with at least one session, anchored to today or yesterday).
- **Subject analytics** with 7-day / all-time scope, horizontal hours-by-subject chart and a detailed performance table.
- **Revision watchlist** on the Goals page showing last studied date and inactivity per subject.
- **CSV export** and **JSON backup export** in Settings.
- **Light / dark theme** with system-independent persistence and reduced-motion support.
- **Fictional demo data loader** (explicitly labeled, never automatically mixed with real records).

## Screenshots

Captured from the production build using fictional data only.

### Dashboard — desktop (1440px)

![Dashboard at 1440px](docs/screenshots/dashboard-1440.png)

### Dashboard — mobile (375px)

![Dashboard at 375px](docs/screenshots/dashboard-375.png)

### Study history — narrow mobile (320px)

![History at 320px](docs/screenshots/history-320.png)

### Subject analytics — desktop (1440px)

![Analytics at 1440px](docs/screenshots/analytics-1440.png)

## Calculation rules

All business logic lives in framework-independent TypeScript modules under `src/domain/`, with deterministic unit tests.

- **Last seven days** = today plus the six preceding **local calendar days**. Dates are stored and computed as `YYYY-MM-DD` strings using local `Date(year, monthIndex, day)` constructors — never `toISOString()` or UTC date parsing — so DST transitions and timezones cannot shift a day.
- **Goal progress** is computed in whole minutes (`goalHours × 60`), eliminating floating-point drift; remaining hours are always exact to the minute.
- **Average confidence** is the arithmetic mean of the 1–5 ratings recorded for the relevant scope. **Weakest subject** is the lowest average confidence over the last 7 days; ties break by fewer minutes studied, then alphabetically.
- **Subject inactivity** measures whole days between a subject's most recent recorded study date and today. Revision alerts trigger at `daysSince >= 2` (up to 3 subjects at once).
- **Goal alert** reports remaining time when below target, exact completion when equal, and overachievement when exceeded. A `0h` goal is supported deterministically.

## Technologies

- **React 18** + **TypeScript 5.8** (strict, `noUncheckedIndexedAccess`)
- **Vite 6** (dev server, production bundling, manual chunks) + **Tailwind CSS 3.4**
- **Recharts 2** for charts; **lucide-react** for icons
- **Vitest 3**, **@testing-library/react**, **@testing-library/user-event**, **jsdom** for automated tests
- **ESLint 9** with `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`
- **Netlify** (`netlify.toml`) for static hosting through GitHub integration

## Installation

Prerequisites: Node.js 20+ (Node 22 LTS recommended) and npm.

```bash
npm ci
```

## Development

```bash
npm run dev
```

Open the local URL printed by Vite. The app is hash-routed (`#dashboard`, `#history`, `#add`, `#analytics`, `#goals`, `#settings`) and requires no environment variables or API keys.

## Production build

```bash
npm run build
npm run preview
```

The build runs `tsc -b` followed by `vite build` and outputs static assets to `dist/`.

## Deployment (GitHub → Netlify)

1. Push this repository to GitHub.
2. In Netlify, choose **Add new site → Import an existing project → GitHub** and select the repository.
3. Build settings (also declared in `netlify.toml`):
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Node version:** `22`
4. Deploy. Every subsequent push to the connected branch triggers an automatic deployment.

## Data storage

All data is stored in the browser under a single versioned key:

```
localStorage["studysprint:data:v2"] = {
  "version": 2,
  "sessions": [
    { "id": "...", "date": "YYYY-MM-DD", "subject": "...", "minutes": 45, "confidence": 4, "createdAt": 1700000000000 }
  ],
  "settings": { "weeklyGoalHours": 10, "theme": "light" }
}
```

- No login, server, cloud sync, cookies or analytics trackers are used.
- Records belong to the browser/profile where they were created. Clearing site data removes them; use **Settings → Export JSON backup** before clearing browser storage.
- On load, corrupt JSON, invalid records and duplicate IDs are handled safely; valid records are preserved and a non-blocking warning is displayed. Legacy unversioned session arrays are migrated to v2.

## Testing

```bash
npm test          # Vitest: 54 deterministic unit + UI integration tests
npm run typecheck # Strict TypeScript check
npm run lint      # ESLint
npm run build     # Production build
```

Test coverage includes:

- **Data entry:** valid records, whitespace trimming, blank fields, invalid calendar dates, future dates, negative/zero/decimal/huge durations, invalid confidence values, duplicate submissions, double-submit guard.
- **Persistence:** save/load round-trip, newest-first ordering, refresh/reopen remount, multiple records, empty storage, corrupt JSON, malformed records, duplicate IDs, legacy migration, unavailable storage.
- **Record management:** edit with validation, invalid edits, delete confirmation, cancel deletion, deleting the final record, immediate recalculation.
- **Analytics:** 7-day inclusive boundaries, outside-window exclusions, DST-safe day differences, multiple sessions per day/subject, average confidence, weakest-subject tie-breaks, empty datasets, goal reached/exceeded/zero/fractional remaining hours, streaks.
- **Filtering:** partial case-insensitive search, exact subject, inclusive date ranges, combined filters, clearing, CSV escaping.
- **Alerts:** recent sessions, inactive subjects, subjects with no history, partial/completed/exceeded weekly goal.

Automated browser QA (Chrome via Playwright) additionally verified all six routes at **320px, 375px, 768px, 1024px and 1440px** with zero horizontal overflow and zero console/page errors, plus add/edit/delete/search/persistence/goal-update flows using fictional data.

## Tools and libraries used

- **AI coding assistant:** OpenCode (model: Hy4.1 flash Free) — used for code generation, tests, documentation and release verification.
- **Languages / runtimes:** TypeScript, JavaScript, HTML, CSS, Node.js 22.24.0 (portable installation), Python 3.15 (local QA helper scripts).
- **Build & UI libraries:** React 18, React DOM, Vite 6, Tailwind CSS 3, PostCSS, Autoprefixer, Recharts 2, lucide-react.
- **Testing & quality:** Vitest 3, @testing-library/react, @testing-library/user-event, @testing-library/jest-dom, jsdom, ESLint 9, typescript-eslint, TypeScript 5.8.
- **Version control & hosting:** Git 2.56.1 (portable installation), GitHub, Netlify.
- **Browser QA:** Google Chrome 159 with playwright-core (QA harness kept outside the repository), plus the in-app OpenCode browser.

## Limitations

- Data is local to one browser/profile; there is no automatic cross-device sync.
- Browser storage can be cleared by the user or by private-browsing policies; export a JSON backup for safekeeping.
- A single session is capped at 1440 minutes and a weekly goal at 200 hours to guard against accidental input errors.
- Confidence averages use the arithmetic mean of session ratings (not minutes-weighted), as documented above.
- Revision alerts cover subjects that already have recorded history; no alerts are invented for unstudied subjects.
- No offline service worker is included: after the initial load, a network connection may be required to fetch Google Fonts (system font fallbacks are provided).
