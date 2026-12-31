# API Observability Dashboard

The web dashboard of the API observability platform: it shows what the users of an iOS app do and what goes wrong for them.
Next.js (App Router), TypeScript and Tailwind. All data comes from the backend; there is no mock data.

```
iOS app + APIObservabilityKit (SDK) --X-API-Key--> backend (NestJS + PostgreSQL) <--login (JWT)-- this dashboard
```

| Repo | What it is |
|---|---|
| `ApiobservailtyKitiOS` | The SDK an iOS app adds |
| `api-observability-backend` | Receives, stores and serves the data |
| `api-observability-dashboard` | This repo |

**Contents:** [Set up a project](#set-up-a-project-for-your-ios-app) · [Run locally](#run-locally) · [Test](#test) · [Deploy](#deploy-vercel) · [Code structure](#code-structure) · [Pages](#users-list-and-one-users-dashboard) · [Notes](#notes)

## Set up a project for your iOS app

One project = one iOS app. You need iOS 17.6+, Xcode 16.3+, and access to the SDK (its Git repository is private; a local SDK folder works too).

> **Android app?** Project → **Settings → Apps → Add platform → Android**, download `api-observability.json`, then follow
> **Docs → Android** or give your agent **APIObservability-Android-AI-Setup.md** (same Settings page). One project can hold
> both apps: each has its own API key, users and data, and lists have an All / iOS / Android switch.

### 1. Create the project
1. Sign up (`/signup`) or log in.
2. **Projects → Create Project**. Enter the app name and its **Bundle ID**, exactly as in Xcode.
3. Copy the **API key**. You can see it again later in the project's **Settings → Project API key**.

### 2. Add the SDK: choose A or B

**A. With an AI coding agent (does everything below for you)**
1. Project → **Settings → AI agent setup guide** → **Download APIObservability-AI-Setup.md**.
2. Put the file in your app's folder, and give Claude Code, Codex or Cursor the prompt shown under the button.
3. Read the agent's final report, then continue with step 6.

**B. By hand**
1. Xcode → **File → Add Package Dependencies…** → `https://github.com/techHunting-Pegasus/ApiobservailtyKitiOS` → branch `main` → tick `APIObservabilityKit` for your app target.
2. Start the SDK when the app launches. The **Docs** button (top right), opened inside the project, shows this code with your key filled in:

```swift
static let isSDKEnabled = true          // your own check goes here

init() {
    if Self.isSDKEnabled { startObservability() }
}

@MainActor
func startObservability() {
    APIObservability.shared.start(configuration: APIObservabilityConfiguration(
        monitoringURL: URL(string: "https://<backend>/api/v1/monitoring/logs"),
        apikey: "<API key>",
        appUserId: nil,                 // the logged-in user's ID, nil = guest
        appUserEmail: nil
    ))
    APIAnalytics.shared.start(configuration: APIAnalyticsConfiguration(
        apiKey: "<API key>",
        endpoint: URL(string: "https://<backend>/api/v1/analytics/events")!
    ))
}
```

### 3. Tell the SDK who the user is
```swift
APIAnalytics.shared.setUserId("user_8841")   // after login: your own account ID, not an email
APIAnalytics.shared.setUserId(nil)           // after logout: guest, shown by device ID
```
After a logout, pass `appUserId: nil` on the next launch. An old ID there puts new data under the user who logged out.

### 4. Turn the SDK on or off per user (optional)
Your app decides (server, remote config, silent push). There is no such button in the dashboard. Off = nothing is captured or sent.
```swift
startObservability()                 // on
APIAnalytics.shared.stop()           // off: events, crashes, performance, player, logs
APIObservability.shared.stop()       // off: API request logs
```

### 5. Finish the setup
| What | How |
|---|---|
| Your own `URLSession(configuration:)` or Alamofire | Wrap the configuration with `APIObservability.shared.configureURLSessionConfiguration(_:)`. Only `URLSession.shared` is captured by itself. |
| SwiftUI screens | `.trackScreen("Home")` on each screen. UIKit screens are automatic. |
| Your own events | `APIAnalytics.shared.logEvent("add_to_cart", parameters: ["price": 9.99])` |
| Logs | `print` and `NSLog` are automatic. `Logger` / `os_log` cannot be captured: use `APILog.info("...")`. |
| Crashes with file and line | Settings → **Download APIObservability-Info.plist**, add it to the app target, then add the Run Script from **Docs → Crashlytics**. |
| Source code next to crashes | Settings → **Upload source code at archive**, then **Docs → Source & AI**. |

**Keep secrets safe.** `APIObservability-Info.plist` holds the API key: commit it only to a **private** repository. Never `print` passwords, OTPs or tokens. The SDK hides them by pattern, which cannot catch everything.

### 6. Check that data arrives
Run the app, use it a little, then open the project and click the user (or **Guest**).

| Data | Where | How long it takes |
|---|---|---|
| `print`, API calls as lines | Realtime logs | about 3 s, updates by itself |
| API request with headers and body | Logs | about 10 s, press Refresh |
| Events and screens | Analytics | up to 30 s, press Refresh |
| Events with the **Debug** toggle on | Debug view | under 1 s; the first one can take a few seconds |
| Crash | Crashes | when the app is opened again after the crash |
| Video playback | Player Observer | when the video ends or fails |
| Memory, CPU, battery | Performance | about 5 minutes |

Nothing arrives?
- `HTTP 401` in the Xcode console: the API key belongs to another project or server.
- `HTTP 400` on API logs: the backend is older than the SDK. Deploy the backend first.
- Nothing at all: the SDK is off, or the app sends to another server than the one this dashboard reads.
- The free server sleeps when unused: the first request can take 30 to 60 seconds.

## Run locally

You need Node.js 24.9+ (the backend's tests need it; the dashboard alone runs on 20+) and PostgreSQL for the backend.

1. Start the backend on port 3001 (see its README). Check http://localhost:3001/health.
2. Start the dashboard:
```bash
npm install
cp .env.example .env.local     # then set both values below in .env.local
npm run dev                    # http://localhost:3000
```

| Variable | Local value | Meaning |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:3001` | Backend this dashboard reads. `.env.example` has the production one. |
| `NEXT_PUBLIC_SDK_BASE_URL` | `http://localhost:3001` | Server shown in Docs, the plist and the AI setup guide. Leave it out to show production. |

Restart `npm run dev` after changing them. Open port **3000**: port 3001 is the backend and answers 404 in a browser. A local app must also send to `http://localhost:3001`, or its data goes elsewhere. `localhost` works in the simulator; a real iPhone needs your Mac's IP address.

## Test
```bash
npm test             # Vitest unit tests (src/**/*.test.ts)
npm run typecheck
npm run build
```

## Deploy (Vercel)
- Production: https://api-observability-dashboard-azure.vercel.app (Vercel project `api-observability-dashboard`, linked to this GitHub repo; pushes to `main` deploy to production).
- Env vars on Vercel: `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_SDK_BASE_URL` = `https://api-observability-backend.onrender.com`. They are read at build time, so redeploy after changing them.
- The backend must allow this origin: `CORS_ORIGINS` on Render.
- Order for a release that changes all three repos: database migration, backend, SDK, dashboard, then the apps. The Docs and the AI setup guide describe the newest SDK, so the SDK must be on its `main` branch before the dashboard goes live.

## Code structure
```
src/
  app/            routes only: (auth) login and signup, (app) pages behind login, (public) player analyzer
  features/       one folder per feature: auth, projects, user-logs, logs, analytics, debug, crashes,
                  performance, player-observer, releases, source-code, ai-fix, setup-guide, player
  components/     ui (Button, Modal, Toast, Empty/Error states, ...) and layout (sidebar, top bar)
  hooks/          shared hooks, e.g. use-user-scope (project + user from the URL)
  lib/api/        one file per backend area; client.ts has the base URL, JWT header and 401 handling
  lib/utils/      pure helpers, with their tests next to them
  lib/session.ts  token and user, kept in localStorage
  types/          response types
```
A page in `app/` only reads the URL and renders a component from `features/`. Components call `lib/api`, never `fetch`.

## Users list and one user's dashboard
```
/projects/:id                       users list (+ Releases, Settings in the sidebar)
/projects/:id/users/:userKey        that user's Logs
        …/analytics  /crashes  /performance  /player  /debug  /realtime  /saved
```
- **Users list**: user ID, email, IP, city / state / country, last seen; search; 50 per page. Not logged in = `Guest` with the device ID. `Unknown` = old records that carry neither ID.
- **One user**: every page below is the same page as before, with only this user's data. `useUserScope()` (`src/hooks/use-user-scope.ts`) reads project and user from the URL; the pages pass its `userKey` to the API, which filters. There is no page for all users together; old links (`/projects/:id/analytics`, …) redirect to the users list.
- **Realtime logs**: the user's lines as they arrive, including `print` (asks the server for lines after the last one, only while the browser tab is visible). Pause, type and level filters, search.
- **Saved logs**: the same lines from the last 7 days, newest first, with type and level filters, search and Load more.
- **Debug view** has a **Debug** toggle for this user. On: events show there within seconds and are also counted in Analytics. Off: Analytics only. The phone learns the change with its next log upload, so it needs the app to be open and `captureLogs` on.
- Code: `src/features/user-logs/`, API calls `src/lib/api/user-logs.ts`, pure helpers `src/lib/utils/user-logs.ts` (both tested).
- Not linked any more, kept for a later all-users view: `player-users-view.tsx`, `player-users-table.tsx`, `player-summary-strip.tsx` in `src/features/player-observer/`.

## Logs page (API health + logs)
- **API health** (top): requests, error rate, p95 latency, no-response count for 1h / 24h / 7d, each vs the previous period; requests-over-time chart; endpoints with most errors / slowest. One call: `GET .../logs/summary`.
- **Request logs**: server-side search (URL, request ID, user ID, email), status chips (2xx / 4xx / 5xx / no response), "Slow (≥ 1s)", newest/oldest sort, **Load more** (`GET .../logs/page`, 50 per page).
- Clicking an endpoint filters the logs to it. Range and filters live in the URL, so a filtered view can be shared and survives refresh.
- **Navigation between project tabs**: `src/app/(app)/projects/[projectId]/loading.tsx` shows a skeleton the moment a sidebar tab is clicked (project pages are dynamic routes, so opening one waits for the server). Filter, search and sub-tab changes only rewrite the query string with `replaceQueryInPlace` (`src/lib/utils/url.ts`, native `history.replaceState`), never `router.replace`: a server round trip for a filter could override a sidebar click made while it was pending, which made tabs look dead until a reload.
- Bulk delete uses one request (`POST .../logs/delete-batch`, max 100).

## Crashes page
- **Crashes** in a user's sidebar: open/resolved issues (same bug = one issue), with crash count, users affected, last app version and last seen. Paged on the server (25 per page).
- Issue page: stack trace of the latest crashes (pick one from the menu), app frames bold, `File.swift:42` in green when symbolicated, a yellow note when the build's dSYM is missing (with its UUID), resolve/reopen, and app version / iOS / device breakdowns.
- **Debug symbols (dSYM)** list on the project **Settings** page, to check that a build's symbols were uploaded.
- **Android**: a yellow note asks for the build's mapping file instead of a dSYM, Settings lists the uploaded mapping files, and "Full stack as text" shows all causes.
- Code: `src/features/crashes/`, API calls in `src/lib/api/crashes.ts`, pure helpers (tested) in `src/lib/utils/crash-frames.ts`.

## Performance page
- **Performance** in a user's sidebar (`/projects/<id>/users/<userKey>/performance`): tabs **Memory**, **CPU**, **Battery**, **Leaks**, and a range of 24 hours / 7 days / 30 days.
- Memory, CPU and Battery show the **problems list first** ("Memory problems", ...: issue, file:line, times seen, peak, last version, last seen; open/resolved; paged on the server), then the chart (bar = average, line = p95) and the per-screen table. Leaks shows only the leaked screens.
- The memory chart comes from per-minute samples, so short spikes appear only in the problems list. On Memory, when there is no memory hotspot yet, a note explains `performanceProfiling: true` (Debug / TestFlight only) and links to Docs → Performance.
- Issue page (`/projects/<id>/users/<userKey>/performance/<issueId>`): **Where in your code** (file:line), the stack of the latest reports (for leaks: **Where it was created**), mark resolved / reopen, and screen / app version / device breakdowns.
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
- Sidebar **Player Observer** inside a user (`/projects/:id/users/:userKey/player`). Not the same as the top-level **Player Analyzer** (browser stream debugger, `features/player`).
- **Users list** (code kept, not linked now, see above): search box (user ID, device ID, content ID or title; debounced, sent to the server), time range (24 hours, 7 days, 30 days), status (worst colour of the user) and guest / logged-in filters, 50 users per page. A guest is shown as `Guest · 3F2A…E01` (device ID). Each row: device and app, playback count, a green / yellow / red health bar, last played. The row's left edge takes the user's worst colour.
- **Totals and top problems** (extra E1): playbacks, users, % player errors, % long buffering, the 5 most common readable errors and the 5 contents with the most problems (a content links to a search for it).
- **One user**: playbacks newest first with content, safe URL, screen, start and watch time, startup time, buffering (count, total, longest) and the readable error title. "Load more" uses the backend cursor.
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
- A **Docs** button in the top bar (every page) opens `/docs`: step-by-step SDK implementation docs with tabs, **Projects** (create a project, API key, add the SDK, start code with the on/off switch, user ID, first check: common to every app), **Logs**, **Analytics**, **Crashlytics** (crash reports plus the full dSYM setup: plist, Run Script phase, Input Files, `DWARF with dSYM File` build setting, checking in Settings → Debug symbols), **Performance** (on by default, the `autoTrackPerformance` / `performanceProfiling` flags, dSYMs, what each tab shows, overhead), **Source & AI** (what is and is never uploaded, Settings switch, `upload-source.sh` post-action, `.obsignore`, the AI button and a free Groq key, privacy), **Releases**, **Player Observer**, **User logs** (users list, realtime and saved logs, turning the SDK on per user).
- Opened from inside a project, the URL carries `?project=<id>` and every code sample is filled with that project's API key and bundle id plus the server URL (`NEXT_PUBLIC_API_BASE_URL`), each with a Copy button. Opened elsewhere, placeholders are shown. `?tab=logs|analytics|crashlytics|performance|source|releases|player|userlogs` opens one tab directly.
- **Download APIObservability-Info.plist** (project Settings, API key section, owners and app managers): builds the plist with the project's API key and the backend URL, so it can be dragged into Xcode instead of typed. The Docs Crashlytics tab explains it.
- The backend URL in the Docs and the plist is `NEXT_PUBLIC_SDK_BASE_URL`, default `https://api-observability-backend.onrender.com`. It is separate from `NEXT_PUBLIC_API_BASE_URL` (what the dashboard itself calls), so a dashboard run against a local backend still gives apps the production URL.
- Code: `src/features/setup-guide/`. All Swift/plist text lives in `guide-snippets.ts` (tested in `guide-snippets.test.ts`) so it is easy to update when the SDK API changes.

- **iOS / Android** switch above the tabs (`?platform=android`). The Android text is `android/android-guide.tsx`, its code samples `android/android-snippets.ts`.

## AI agent setup guide
- **Android** has its own file, `APIObservability-Android-AI-Setup.md` (`android/android-ai-guide.ts`): same tasks, same order, same event names as iOS (a test compares both). Which guide a platform gets is set in `src/features/projects/platform-setup.ts`.
- Project **Settings → AI agent setup guide** (owners and app managers) downloads `APIObservability-AI-Setup.md`. A developer gives it to Claude Code, Codex, Cursor or any coding agent with the prompt shown under the button, and the agent adds the SDK end to end: Swift package, `APIObservability-Info.plist` (committed, private repositories only), an `ObservabilitySetup.swift` that reads the key from that plist and has the per-user on/off switch, login / logout, URLSession wrapping, screens, events, logs, dSYM Run Script, source upload post-action, then verification checks and a final report.
- "Include API key" (on by default) fills in the real key; untick it for a copy with `YOUR_PROJECT_API_KEY`, and the agent asks for the key instead.
- Built in the browser by `buildAiIntegrationGuide()` in `src/features/setup-guide/ai-integration-guide.ts` from the same snippets as the Docs page (tested in `ai-integration-guide.test.ts`). No backend endpoint. The file also states the current "Upload source code at archive" switch. Bump `AI_GUIDE_VERSION` when its structure changes.
- The guide points agents at the SDK package `https://github.com/techHunting-Pegasus/ApiobservailtyKitiOS`, branch `main` (needs the SDK's `Package.swift`). A developer without access to that repo gives the agent a local SDK folder instead.

## Notes
- The dashboard sends only the login token (JWT), never `X-API-Key`.
- Any 401 answer on a logged-in request clears the session and goes to `/login`.
- A project's API key is fetched only when someone asks for it (Settings, Docs, downloads) and is never saved in the browser.
- Search, filters and sorting on the Logs page run on the server, over all logs and not only the loaded page.
