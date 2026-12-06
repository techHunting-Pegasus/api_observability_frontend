# Player Analyzer — Plan (for approval)

Status: **approved and built**, with these changes from the original plan (decided by the user):
- Placement: a top-level **Player Analyzer** sidebar item next to Projects (`/player`), not inside a project.
- Everything stays in the browser: no backend table, no upload. Saved streams use localStorage. No backend or iOS SDK changes.
- The sections below are the original plan; where they mention a backend `PlayerPreset` table or per-project routes, that was dropped.

## 1. Understanding

A new **Player Analyzer** page inside each project in the dashboard. You paste a stream URL, press Play, and the video plays in an embedded player with a **live console** under it that logs everything the player does.

Two modes:

1. **Clear stream**: HLS (`.m3u8`), DASH (`.mpd`) or MP4. Just a URL.
2. **DRM stream**: stream URL + license URL (+ certificate URL for FairPlay) + optional license headers/token. Can be saved as a **preset** and replayed.

It must be **browser-aware**: at start it detects the browser and what it can do (MSE, native HLS, Widevine / FairPlay / PlayReady, codecs) and logs it, so when a stream works in Chrome/Brave but fails in Safari, the console says *why*.

Logs can be exported (JSON, TXT, and a HAR-like network list).

## 2. Repos affected

| Repo | Change | Needed for v1? |
|---|---|---|
| Dashboard (Next.js) | New page, player wrapper, console, capability probe, export | Yes |
| Backend (NestJS) | `PlayerPreset` table + CRUD API | Yes (if presets are saved per project, see Q2) |
| Backend (NestJS) | License proxy endpoint (for CORS-blocked license servers) | No, phase 2 (see Q3) |
| iOS SDK | Nothing | — |

## 3. Files (dashboard)

Following the existing `src/features/<name>` + `src/app/(app)/projects/[projectId]/<name>` pattern (same as Releases):

```
src/app/(app)/projects/[projectId]/player/page.tsx    // route, thin
src/features/player/
  player-analyzer.tsx      // page layout: form + player + console + metrics
  stream-form.tsx          // URL / mode / DRM fields / presets dropdown (react-hook-form + zod, already used)
  player-console.tsx       // virtualised-ish log list, level filter, search, export buttons
  player-metrics.tsx       // startup time, rebuffer count/time, current bitrate, dropped frames
  capability-panel.tsx     // browser + DRM + codec support table
src/lib/player/
  player-engine.ts         // interface PlayerEngine { load, destroy, on(event) }
  shaka-engine.ts          // Shaka implementation (only file that imports shaka)
  capability-probe.ts      // detects browser, MSE, native HLS, key systems, codecs
  failure-explainer.ts     // maps error codes + capabilities -> plain-English reason
  log-store.ts             // in-memory ring buffer (cap ~5,000 entries) + subscribe
  redact.ts                // masks tokens / auth headers / query secrets before logging
  export-logs.ts           // JSON / TXT / HAR-like builders
  *.test.ts                // unit tests for probe mapping, explainer, redact, export, log-store
src/lib/api/player-presets.ts   // presets API client
src/types/player.ts
src/components/layout/app-shell.tsx  // + "Player" nav item (one line)
```

Backend (if presets go to DB):

```
prisma/schema.prisma           // + model PlayerPreset
src/player-presets/            // module, controller, service, dto, spec (same shape as releases/)
```

## 4. Data flow

```
 User fills form ──► StreamForm (zod validation)
                         │
                         ▼
             CapabilityProbe (runs once on page open) ──► LogStore ("env" entries)
                         │
                         ▼
        PlayerEngine (Shaka) ── loads manifest / segments / license ──► CDN, license server
                         │  events: manifest, variant switch, buffering,
                         │  EME (keystatuseschange), request/response filters,
                         │  errors
                         ▼
                     LogStore (redacted, capped ring buffer)
                     │            │                 │
                     ▼            ▼                 ▼
               PlayerConsole  PlayerMetrics   ExportLogs (JSON/TXT/HAR)
                                                 (download in browser)

 Presets:  StreamForm ◄──► /projects/:id/player-presets (backend, Postgres)
```

All playback and logging happens **in the user's browser**. The backend only stores presets (and, in phase 2, optionally proxies license calls).

## 5. Architecture and patterns

- **Strategy / Adapter: `PlayerEngine` interface.** The UI never talks to Shaka directly. `shaka-engine.ts` adapts Shaka's events to our own small event list (`manifestLoaded`, `variantChanged`, `buffering`, `licenseRequest`, `licenseResponse`, `error`, …). *Why:* if we ever add a native-`<video>`-only engine for Safari debugging, or swap libraries, only one file changes; and the console/metrics can be unit-tested with a fake engine.
- **Observer: `LogStore`.** Engine and probe *publish*, console/metrics/export *subscribe*. *Why:* keeps React components dumb and avoids prop-drilling a fast-changing log array; the store also enforces the cap and redaction in one place.
- **Pure functions** for `capability-probe` mapping, `failure-explainer`, `redact`, `export-logs` so they are easy to unit test (same style as `src/lib/utils/*.ts` today).
- **Repository** on the backend for presets (same as other NestJS modules).

### Browser awareness (how "why it fails" works)

At start, `CapabilityProbe` logs:
- Browser name/version/engine (from `navigator.userAgentData` with UA fallback).
- `MediaSource` / `ManagedMediaSource` available? `video.canPlayType('application/vnd.apple.mpegurl')` (native HLS)?
- `requestMediaKeySystemAccess` for `com.widevine.alpha`, `com.apple.fps` / `com.apple.fps.1_0`, `com.microsoft.playready`, `org.w3.clearkey` (with robustness levels).
- Codec checks: H.264, HEVC, AV1, VP9, AAC, AC-3/E-AC-3 via `MediaSource.isTypeSupported` / `mediaCapabilities.decodingInfo`.
- Page is HTTPS? (EME needs a secure context.)

`FailureExplainer` then turns errors into sentences, for example:
- "Widevine is not available in Safari. This stream only has Widevine keys, so it cannot play here. Use FairPlay or test in Chrome."
- "License request was blocked by CORS. The license server does not allow requests from this site."
- "Manifest is `http://` but the dashboard is `https://` (mixed content). The browser blocked it."
- "Codec `hvc1` (HEVC) is not supported in this Chrome build."
- "FairPlay certificate could not be loaded (HTTP 403)."

### FairPlay specifics
- Load the certificate from the cert URL (binary or base64, auto-detect).
- Send SPC to the license URL, parse CKC response. Common vendor formats differ (raw binary vs `spc=<base64>` form vs JSON `{ "ckc": … }`), so the form gets a **"License request format"** dropdown: `raw`, `base64 form (spc=)`, `JSON`. Default `raw`.
- Optional custom headers (key/value list) and an optional token field.
- On Safari, Shaka uses the native HLS player for FairPlay by default (`streaming.useNativeHlsForFairPlay`). That means fewer segment-level events on Safari; the console will say so instead of pretending.

### Metrics shown live
Startup time (Play click → first frame), rebuffer count and total stall time, current/avg bitrate and resolution, bitrate switch count, dropped frames, estimated bandwidth. These come from Shaka's `getStats()` polled every 1s while playing.

### Security / privacy
- **No secrets in logs**: `redact.ts` masks `Authorization`, `Cookie`, `X-*-Token`-style headers, token fields and common query params (`token`, `sig`, `key`, `auth`, `Policy`, `Signature`, `Key-Pair-Id`) before anything enters the LogStore, so exports are safe to share.
- License **bodies** (SPC/CKC) are logged only as size + first bytes hash, never in full.
- Presets: headers/token are stored, but shown masked in the UI, and never logged.

## 6. Edge cases and failures

| Case | What happens |
|---|---|
| Bad / unreachable URL, 403/404 | Error logged with HTTP status + URL (redacted) + explanation |
| CORS blocked (manifest, segment or license) | Browser hides the real reason; we detect `status 0 + network error` and explain "likely CORS" |
| `http://` stream on `https://` dashboard | Detected **before** load, warn immediately (mixed content) |
| DRM not supported in this browser | Checked before load against the probe result; clear message |
| Huge / long-running session | LogStore is a ring buffer (cap ~5k), old entries dropped with a "N entries dropped" marker |
| User loads a new stream while one is playing | Engine `destroy()` first, then new load; logs get a session divider |
| User leaves the page | Engine destroyed on unmount (no leaked MediaKeys / network) |
| Live stream | Works the same; metrics include live latency |
| SSR (Next.js) | Shaka is browser-only, loaded with dynamic `import()` on the client only |

## 7. Trade-offs and decisions

### Player library — recommend **Shaka Player** (one new dependency)
| Option | Pros | Cons |
|---|---|---|
| **Shaka Player** (recommended) | One library for HLS + DASH + MP4; Widevine, PlayReady and FairPlay built in; rich events (`variantchanged`, `buffering`, request/response filters for license debugging); actively maintained (v5.3.x as of Nov 2026); Apache-2.0 | ~250–300 KB gzipped extra, only on this page (lazy-loaded so other pages are not affected) |
| hls.js + dash.js + native Safari | Each is smaller | Three different event models to normalise; FairPlay is weaker; much more code for us |
| Native `<video>` only | Zero deps | Chrome can't play HLS/DASH without MSE library; almost no events |

Justification under the "no new deps" rule: a stream debugger without a real player library is not possible, and Shaka replaces what would otherwise be two libraries.

### Presets storage — recommend **backend table, per project**
- **Backend `PlayerPreset` (recommended):** shared across devices and team members of the project, fits the per-project nav. Small table, paginated list.
- **localStorage:** zero backend work, but lost on another browser — and this tool is literally about switching browsers (Chrome ↔ Safari), so presets would not follow you. That's why I prefer the backend.

### License proxy (CORS) — recommend **phase 2, opt-in**
Many license servers only allow their own app's origin, so the browser blocks the call. A backend proxy fixes that, but a proxy that forwards anything is an open relay. If we build it: auth required, only POST, only to hosts in a per-project allow-list, body size cap (e.g. 64 KB), rate limit, timeout, no logging of bodies/headers. v1 just detects and explains CORS failures.

### Where in the nav
New item **"Player"** under each project (next to Releases), since presets belong to a project.

## 8. Testing plan
- Unit (vitest): capability mapping, failure explainer, redact, export builders, log-store cap, preset form schema. Backend: preset service spec.
- Manual end-to-end with public test streams: clear HLS + DASH (Chrome + Safari), Widevine DASH demo (Chrome), FairPlay with your own stream (Safari), a deliberate mixed-content and a deliberate 404 case.
- What I can't fully test myself: real FairPlay (needs your cert + license server) and real Safari on your Mac — I'll give exact manual steps.

## 9. Proposed phases
1. **v1:** page + Shaka engine + capability probe + console + metrics + export + failure explainer + presets (backend).
2. **v2:** optional license proxy with allow-list; maybe compare-run (same preset, two browsers, diff the logs).
