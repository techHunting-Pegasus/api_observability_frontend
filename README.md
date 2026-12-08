# API Observability Dashboard

Next.js (App Router) + TypeScript + Tailwind. Talks to the real backend, no mock data.

## Run
```bash
npm install
cp .env.example .env.local   # NEXT_PUBLIC_API_BASE_URL=https://api-observability-backend.onrender.com
npm run dev                  # http://localhost:3000
```
Render free tier cold start ho sakta hai: pehli request 30-60s tak slow ho sakti hai.

## Deploy (Vercel)
- Production: https://api-observability-dashboard-azure.vercel.app (Vercel project `api-observability-dashboard`, linked to this GitHub repo; pushes to `main` deploy to production).
- Env vars on Vercel: `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_SDK_BASE_URL` = `https://api-observability-backend.onrender.com`. They are read at build time, so redeploy after changing them.
- The backend must allow this origin: `CORS_ORIGINS` on Render.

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
- **Navigation between project tabs**: `src/app/(app)/projects/[projectId]/loading.tsx` shows a skeleton the moment a sidebar tab is clicked (project pages are dynamic routes, so opening one waits for the server). Filter, search and sub-tab changes only rewrite the query string with `replaceQueryInPlace` (`src/lib/utils/url.ts`, native `history.replaceState`), never `router.replace`: a server round trip for a filter could override a sidebar click made while it was pending, which made tabs look dead until a reload.
- Bulk delete uses one request (`POST .../logs/delete-batch`, max 100).

## Crashes page
- **Crashes** in the project sidebar: open/resolved issues (same bug = one issue), with crash count, users affected, last app version and last seen. Paged on the server (25 per page).
- Issue page: stack trace of the latest crashes (pick one from the menu), app frames bold, `File.swift:42` in green when symbolicated, a yellow note when the build's dSYM is missing (with its UUID), resolve/reopen, and app version / iOS / device breakdowns.
- **Debug symbols (dSYM)** list on the project **Settings** page, to check that a build's symbols were uploaded.
- Code: `src/features/crashes/`, API calls in `src/lib/api/crashes.ts`, pure helpers (tested) in `src/lib/utils/crash-frames.ts`.

## Performance page
- **Performance** in the project sidebar (`/projects/<id>/performance`): tabs **Memory**, **CPU**, **Battery**, **Leaks**, and a range of 24 hours / 7 days / 30 days.
- Memory, CPU and Battery show the **problems list first** ("Memory problems", ...: issue, file:line, times seen, peak, last version, last seen; open/resolved; paged on the server), then the chart (bar = average, line = p95) and the per-screen table. Leaks shows only the leaked screens.
- The memory chart comes from per-minute samples, so short spikes appear only in the problems list. On Memory, when there is no memory hotspot yet, a note explains `performanceProfiling: true` (Debug / TestFlight only) and links to Docs → Performance.
- Issue page (`/projects/<id>/performance/<issueId>`): **Where in your code** (file:line), the stack of the latest reports (for leaks: **Where it was created**), mark resolved / reopen, and screen / app version / device breakdowns.
- Code: `src/features/performance/`, API calls in `src/lib/api/performance.ts`, pure helpers (tested) in `src/lib/utils/performance-format.ts` and `src/lib/utils/performance-series.ts`.
- Test: `npm test` runs `performance-format.test.ts` and `performance-series.test.ts`. End to end: run the SDK demo app with `-APIObsPerfTest` against a local backend and open the page.

## Source code and AI fix suggestions
- Crash and performance issue pages show **Where in your code**: the uploaded source lines around the first app frame of the latest report (a leak shows its class definition), problem line highlighted. Clicking an app frame in the stack shows that frame's code. When there is no source, a short note says why (with a link to Docs → Source & AI).
- **Explain and suggest a fix** (only when the server has an AI key and the project has AI suggestions on): likely cause, confidence, at least two fixes with code and a Copy button, similar issues (Stack Overflow, GitHub), "Ask again" after 10 minutes. Labeled "AI suggestion, check before applying".
- Project **Settings → Source code and AI**: "Upload source code at archive" (off by default), "AI fix suggestions" (on by default) and "Record commit author email on releases" (on by default).
- Code: `src/features/source-code/code-snippet.tsx`, `src/features/ai-fix/fix-suggestion-panel.tsx`, `src/features/projects/project-features.tsx`, API calls in `src/lib/api/source.ts` and `src/lib/api/ai-fix.ts`, pure helpers (tested) in `src/lib/utils/source-snippet.ts` and `src/lib/utils/ai-fix-format.ts`. `StackTrace` takes an optional `onSelectFrame`; without it nothing changes.

## Releases page (Release Monitor)
- Every Xcode Archive of the app, newest first (server-side paging, 25 per page), searchable by version, build, commit hash, author or branch. Each row: version (build), short commit hash, branch and message, author name and email, commit time, archive time and last upload time, and crash / performance report counts for that exact build. "uncommitted changes" marks an archive made with local changes.
- Release detail: full commit, build UUIDs, first and last upload, how many times it was archived, crash and performance numbers, top crash issues (links to the issue pages), and Delete (project owner only; reports are kept).
- Data comes from the SDK's `scripts/report-release.sh`, which the dSYM Run Script phase runs on every Archive. Settings → "Record commit author email on releases" (on by default) drops the email on the server.
- Code: `src/features/releases/`, `src/app/(app)/projects/[projectId]/releases/`, API calls in `src/lib/api/releases.ts`, types in `src/types/releases.ts`, Docs → Releases in `src/features/setup-guide/releases-guide.tsx`.

## Player Observer page (video playbacks per user)
- Sidebar **Player Observer** inside a project (`/projects/:id/player`). Not the same as the top-level **Player Analyzer** (browser stream debugger, `features/player`).
- **Users list**: search box (user ID, device ID, content ID or title; debounced, sent to the server), time range (24 hours, 7 days, 30 days), status (worst colour of the user) and guest / logged-in filters, 50 users per page. A guest is shown as `Guest · 3F2A…E01` (device ID). Each row: device and app, playback count, a green / yellow / red health bar, last played. The row's left edge takes the user's worst colour.
- **Totals and top problems** (extra E1): playbacks, users, % player errors, % long buffering, the 5 most common readable errors and the 5 contents with the most problems (a content links to a search for it).
- **One user** (`/projects/:id/player/users/:userKey`): playbacks newest first with content, safe URL, screen, start and watch time, startup time, buffering (count, total, longest) and the readable error title. "Load more" uses the backend cursor.
- **Playback panel** (click a row): header facts, a red **error card** (title, what it means, what to check, then every raw value with a Copy button), the **timeline** of key events (the error red, the longest buffer of a yellow playback yellow), and **Related API calls** links (extra E2) that open Logs searched by the user ID or content ID.
- Colours are decided by the backend (5 s single buffer / 15 s total, env settings). Every dot also has a text label for colour-blind users. All filters live in the URL, so a filtered view can be shared.
- Docs → **Player Observer** tab: the two optional SDK lines (`setUserId`, `setPlayerContent`).
- **Delete** (project owner only, like deleting logs; the backend refuses others and the dialog shows its message): **Delete playback** at the bottom of the playback panel, and **Delete all playbacks of this user** on the user page (all time ranges; afterwards it goes back to the users list). Both ask for confirmation first (`player-delete-dialogs.tsx`, the same `ConfirmDialog` as logs).
- **Retention**: the backend deletes playbacks older than 10 days every night (`PLAYER_RETENTION_DAYS`).
- Code: `src/features/player-observer/`, routes `src/app/(app)/projects/[projectId]/player/`, API calls `src/lib/api/player-observer.ts`, types `src/types/player-observer.ts`, pure helpers and their tests `src/lib/utils/player-observer(.test).ts`.

## Player Analyzer (stream debugger)
- **Public too**: `/player-analyzer` works without login (button in the top-right of the login page). Same component as the in-app `/player`; safe to be public because it never calls our backend.
- **Player Analyzer** in the sidebar (next to Projects, not inside a project): paste an HLS (`.m3u8`), DASH (`.mpd`) or MP4 URL and press **Play**. **DRM** tab adds license URL, certificate URL (FairPlay), optional license headers, and the FairPlay request format (raw SPC / `spc=` form / JSON).
- On open it checks this browser: name/engine, MSE, native HLS, EME, Widevine / FairPlay / PlayReady / ClearKey, and key codecs. Before each play it runs pre-checks (mixed content, DRM not available in this browser, unknown format). Player errors get a plain-English "Why:" line (CORS, HTTP status, wrong DRM for this browser, FairPlay certificate/license problems).
- Console: level/category filters, search, auto-scroll; export as **JSON**, **TXT** or **HAR** (network requests). Live metrics: startup time, rebuffers, bitrate, resolution, bandwidth estimate, quality switches, dropped frames.
- **Browser-only by design**: logs live in memory for this tab (max 5,000 entries) and are never uploaded; saved streams are in this browser's localStorage (`playerAnalyzer.presets.v1`). No backend or iOS SDK changes. Tokens, signed-URL params and auth headers are masked in the console and in exports.
- Player library: Shaka Player, lazy-loaded only on this page. Code: `src/lib/player/` (pure logic + `shaka-engine.ts` adapter behind a `PlayerEngine` interface), `src/features/player/` (UI), route `src/app/(app)/player`.
- Not in v1: a proxy for license servers that block this site with CORS (the console explains the CORS failure instead).
- Manual test: Free → `https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8`; DRM (Chrome/Brave with Widevine) → stream `https://storage.googleapis.com/shaka-demo-assets/angel-one-widevine/dash.mpd`, license `https://cwip-shaka-proxy.appspot.com/no_auth`. Open the Widevine one in Safari to see the "Safari only supports FairPlay" explanation.

## Docs page
- A **Docs** button in the top bar (every page) opens `/docs`: step-by-step SDK implementation docs with 6 tabs, **Projects** (create a project, API key, add the SDK, start code: common to every app), **Logs**, **Analytics**, **Crashlytics** (crash reports plus the full dSYM setup: plist, Run Script phase, Input Files, `DWARF with dSYM File` build setting, checking in Settings → Debug symbols), **Performance** (on by default, the `autoTrackPerformance` / `performanceProfiling` flags, dSYMs, what each tab shows, overhead), **Source & AI** (what is and is never uploaded, Settings switch, `upload-source.sh` post-action, `.obsignore`, the AI button and a free Groq key, privacy).
- Opened from inside a project, the URL carries `?project=<id>` and every code sample is filled with that project's API key and bundle id plus the server URL (`NEXT_PUBLIC_API_BASE_URL`), each with a Copy button. Opened elsewhere, placeholders are shown. `?tab=logs|analytics|crashlytics|performance|source` opens one tab directly.
- **Download APIObservability-Info.plist** (project Settings, API key section, owners and app managers): builds the plist with the project's API key and the backend URL, so it can be dragged into Xcode instead of typed. The Docs Crashlytics tab explains it.
- The backend URL in the Docs and the plist is `NEXT_PUBLIC_SDK_BASE_URL`, default `https://api-observability-backend.onrender.com`. It is separate from `NEXT_PUBLIC_API_BASE_URL` (what the dashboard itself calls), so a dashboard run against a local backend still gives apps the production URL.
- Code: `src/features/setup-guide/`. All Swift/plist text lives in `guide-snippets.ts` (tested in `guide-snippets.test.ts`) so it is easy to update when the SDK API changes.

## AI agent setup guide
- Project **Settings → AI agent setup guide** (owners and app managers) downloads `APIObservability-AI-Setup.md`. A developer gives it to Claude Code, Codex, Cursor or any coding agent with the prompt shown under the button, and the agent adds the SDK end to end: Swift package, `APIObservability-Info.plist` (git-ignored), an `ObservabilitySetup.swift` that reads the key from that plist, URLSession wrapping, screens, dSYM Run Script, source upload post-action, then verification checks and a final report.
- "Include API key" (on by default) fills in the real key; untick it for a copy with `YOUR_PROJECT_API_KEY`, and the agent asks for the key instead.
- Built in the browser by `buildAiIntegrationGuide()` in `src/features/setup-guide/ai-integration-guide.ts` from the same snippets as the Docs page (tested in `ai-integration-guide.test.ts`). No backend endpoint. The file also states the current "Upload source code at archive" switch. Bump `AI_GUIDE_VERSION` when its structure changes.
- The guide points agents at the SDK package `https://github.com/techHunting-Pegasus/ApiobservailtyKitiOS`, branch `main` (needs the SDK's `Package.swift`). A developer without access to that repo gives the agent a local SDK folder instead.

## Notes
- Sirf JWT use hota hai; `X-API-Key` dashboard me kabhi nahi.
- Koi bhi 401 (authenticated) → session clear → `/login`.
- Project API key sirf create dialog ke state me rehti hai, kahin persist nahi hoti.
- Backend me single-project GET nahi hai, isliye project name/bundle ID `GET /projects` list se nikalte hain.
- Logs page par search, filters aur sort server-side hain (sab logs par kaam karte hain, sirf loaded page par nahi).
