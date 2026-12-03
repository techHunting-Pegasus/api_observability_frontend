# API Observability Dashboard

Next.js (App Router) + TypeScript + Tailwind. Talks to the real backend, no mock data.

## Run
```bash
npm install
cp .env.example .env.local   # NEXT_PUBLIC_API_BASE_URL=https://api-observability-backend.onrender.com
npm run dev                  # http://localhost:3000
```
Render free tier cold start ho sakta hai: pehli request 30-60s tak slow ho sakti hai.

## Structure
- `src/lib/api/` — `client.ts` (base URL, JWT header, 401 handling), `auth.ts`, `projects.ts`, `logs.ts`, `analytics.ts`
- `src/lib/utils/logs-health.ts` — pure helpers for API health + log filters (query string, URL state, percent change)
- `src/features/logs/health/` — API health section: `health-strip` (4 KPI tiles), `requests-chart` (ok vs failed bars), `top-endpoints`
- `src/features/logs/use-logs-page.ts` — cursor pagination hook (Load more, abort on filter change)
- `src/features/logs/use-logs-view-state.ts` — range + filters stored in the page URL
- `src/lib/session.ts` — token + user persisted in localStorage
- `src/features/{auth,projects,logs}` — feature components (CurlPanel, JsonViewer, LogTable, dialogs...)
- `src/components/ui` — Button, Modal/ConfirmDialog, Toast, Skeleton, Empty/Error states
- `src/app` — routes: `/login`, `/signup`, `/dashboard`, `/projects/[projectId]`, `/projects/[projectId]/logs/[requestId]`

## Test
```bash
npm test             # Vitest unit tests (src/**/*.test.ts)
npm run typecheck
npm run build
```

## Project page (API health + logs)
- **API health** (top): requests, error rate, p95 latency, no-response count for 1h / 24h / 7d, each vs the previous period; requests-over-time chart; endpoints with most errors / slowest. One call: `GET .../logs/summary`.
- **Request logs**: server-side search (URL, request ID, user ID, email), status chips (2xx / 4xx / 5xx / no response), "Slow (≥ 1s)", newest/oldest sort, **Load more** (`GET .../logs/page`, 50 per page).
- Clicking an endpoint filters the logs to it. Range and filters live in the URL, so a filtered view can be shared and survives refresh.
- Bulk delete uses one request (`POST .../logs/delete-batch`, max 100).

## Crashes page
- **Crashes** in the project sidebar: open/resolved issues (same bug = one issue), with crash count, users affected, last app version and last seen. Paged on the server (25 per page).
- Issue page: stack trace of the latest crashes (pick one from the menu), app frames bold, `File.swift:42` in green when symbolicated, a yellow note when the build's dSYM is missing (with its UUID), resolve/reopen, and app version / iOS / device breakdowns.
- **Debug symbols (dSYM)** list on the project **Settings** page, to check that a build's symbols were uploaded.
- Code: `src/features/crashes/`, API calls in `src/lib/api/crashes.ts`, pure helpers (tested) in `src/lib/utils/crash-frames.ts`.

## Docs page
- A **Docs** button in the top bar (every page) opens `/docs`: step-by-step SDK implementation docs with 4 tabs, **Projects** (create a project, API key, add the SDK, start code: common to every app), **Logs**, **Analytics**, **Crashlytics** (crash reports plus the full dSYM setup: plist, Run Script phase, Input Files, `DWARF with dSYM File` build setting, checking in Settings → Debug symbols).
- Opened from inside a project, the URL carries `?project=<id>` and every code sample is filled with that project's API key and bundle id plus the server URL (`NEXT_PUBLIC_API_BASE_URL`), each with a Copy button. Opened elsewhere, placeholders are shown. `?tab=logs|analytics|crashlytics` opens one tab directly.
- **Download APIObservability-Info.plist** (project Settings, API key section, owners and app managers): builds the plist with the project's API key and the backend URL, so it can be dragged into Xcode instead of typed. The Docs Crashlytics tab explains it.
- The backend URL in the Docs and the plist is `NEXT_PUBLIC_SDK_BASE_URL`, default `https://api-observability-backend.onrender.com`. It is separate from `NEXT_PUBLIC_API_BASE_URL` (what the dashboard itself calls), so a dashboard run against a local backend still gives apps the production URL.
- Code: `src/features/setup-guide/`. All Swift/plist text lives in `guide-snippets.ts` (tested in `guide-snippets.test.ts`) so it is easy to update when the SDK API changes.

## Notes
- Sirf JWT use hota hai; `X-API-Key` dashboard me kabhi nahi.
- Koi bhi 401 (authenticated) → session clear → `/login`.
- Project API key sirf create dialog ke state me rehti hai, kahin persist nahi hoti.
- Backend me single-project GET nahi hai, isliye project name/bundle ID `GET /projects` list se nikalte hain.
- Logs page par search, filters aur sort server-side hain (sab logs par kaam karte hain, sirf loaded page par nahi).
