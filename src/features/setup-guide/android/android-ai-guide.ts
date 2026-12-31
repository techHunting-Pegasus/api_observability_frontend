import { API_KEY_PLACEHOLDER } from "../guide-snippets";
import { fence, hasRealKey, oneLine, testEventCurl } from "../ai-integration-guide";
import type { AiGuideSource } from "@/features/projects/platform-setup";
import {
  ANDROID_CONFIG_FILE_NAME,
  ANDROID_GRADLE_SCRIPT_NAME,
  ANDROID_SDK_FILE_NAME,
  androidConfig,
  androidCrashTestCode,
  androidEventCode,
  androidGradleCode,
  androidGroovyGradleCode,
  androidInterceptorCode,
  androidNavigationCode,
  androidObsignoreExample,
  androidPlayerAnalyticsCode,
  androidPlayerCode,
  androidScreenCode,
  androidStartCode,
  androidUserCode,
} from "./android-snippets";

/**
 * Builds the Markdown file a developer gives to an AI coding agent so it adds the
 * Android SDK end to end. The Android twin of ai-integration-guide.ts: the same
 * tasks in the same order, and the same event names, so both platforms can be compared.
 */

/** Bump when the structure of the file changes, so a report can say which version an agent followed. */
export const ANDROID_AI_GUIDE_VERSION = 1;

export const ANDROID_AI_GUIDE_FILE_NAME = "APIObservability-Android-AI-Setup.md";

/** The one line a developer pastes into their agent together with the file. */
export const ANDROID_AI_GUIDE_PROMPT =
  `Read ${ANDROID_AI_GUIDE_FILE_NAME} completely. Before you change anything, review this whole Android project properly: every screen, ` +
  "login, signup and logout, payments and in-app purchases, the video player, every OkHttp client, and how the logged-in user's data is parsed and stored. " +
  "Then implement every task in the file fully and working, without missing any screen or event. Never add anything that can crash, " +
  "slow down or lag the app. Finish with the report the file asks for.";

function headerSection(input: AiGuideSource): string {
  const keyLine = hasRealKey(input)
    ? "filled in below (it lives in the config file, which is committed with the app)"
    : `not included. Ask the human for it, or for the ${ANDROID_CONFIG_FILE_NAME} they downloaded from project Settings`;
  return `# APIObservability Android SDK: setup guide for AI coding agents

> **For the AI agent.** This file tells you how to add the APIObservability Android SDK to this app, end to end.
> Read the whole file first, then do the tasks in order. Work in small steps and build after each task.
> **For the developer.** Give this file to your agent (Claude Code, Codex, Cursor, ...) with this prompt:
> "${ANDROID_AI_GUIDE_PROMPT}"

| Value | |
|---|---|
| Project | ${oneLine(input.projectName)} |
| Package name (applicationId) | \`${oneLine(input.appIdentifier)}\` |
| Server (baseUrl) | \`${input.baseUrl}\` |
| API key | ${keyLine} |
| SDK files | \`${ANDROID_SDK_FILE_NAME}\` and \`${ANDROID_GRADLE_SCRIPT_NAME}\`, from the human |
| Generated | ${input.generatedAt.toISOString().slice(0, 10)} · guide version ${ANDROID_AI_GUIDE_VERSION} |

What the app gets: every OkHttp request logged with the logged-in user's id and email (sensitive headers and fields masked),
analytics for every screen, login, signup, payment, purchase and video player action, crash reports with class, file and line,
performance monitoring (memory, CPU, frozen screens, leaked Activities), live and saved logs per user (Logcat included),
source snippets and AI fix suggestions on issues, and every release build listed in the Release Monitor.`;
}

function rulesSection(): string {
  return `## Rules for the agent (follow all of them)

**Most important: the app must never crash, slow down or lag because of this work, and monitoring must keep working.**
- No \`!!\`, no \`lateinit\` that may be unset, no \`error()\` or \`throw\` in anything you add (the only exception is the test crash button in Task 6). If a value is missing, skip the event and carry on.
- Never block the main thread: no \`runBlocking\`, no waiting, no network or disk work. The SDK already sends everything in the background.
- Never call an SDK function in a tight loop, on every recomposition or per video frame. In Compose, log from a click handler or \`LaunchedEffect\`, never directly in the body of a composable.
- An analytics call must never change what the app does: same navigation, same requests, same player and purchase behaviour.

1. **Additive changes only.** Never delete, rename or rewrite existing code, modules, build types, flavors or Gradle settings except the ones this file names.
2. Do **not** change signing, applicationId, version numbers, \`minSdk\`, or the versions of Gradle, the Android plugin, Kotlin or any library. If the app's \`minSdk\` is **below 24**, stop and ask the human.
3. The API key goes **only** in \`${ANDROID_CONFIG_FILE_NAME}\`, which is committed with the app. Never write the key in Kotlin, Java, Gradle files, \`strings.xml\` or the manifest. If the app's repository is **public**, stop and ask the human first.
4. Keep the SDK's default masking of sensitive headers and body keys (authorization, cookie, password, token, ...): only ever **add** names to it. Never put passwords, OTPs, tokens, card numbers, CVV or purchase tokens in any event.
   The same is true for \`Log\`, Timber, \`println\` and \`APILog\`: these lines are uploaded. The SDK hides secrets by pattern, which cannot catch everything. List every existing line that prints a secret in your report; do not add new ones.
5. The test crash button must only exist in debug builds.
6. **Security check:** before your first build, look at the Gradle files (\`build.gradle*\`, \`settings.gradle*\`, \`init.gradle*\`) for tasks that download and run remote code (for example \`curl ... | sh\`). If you find one, **do not build**. Stop and warn the human.
7. Ask the human only for what Task 0 says may be missing. Everything else is in this file.
8. If a build fails twice with the same error, stop and report the error instead of trying random changes.
9. **Complete, not partial.** Every screen, every OkHttp client, every login/signup/logout path, every payment and purchase path and every player action you found in Task 0 must be covered. Do not stop at examples or "main" screens.`;
}

function discoverSection(input: AiGuideSource): string {
  const keyTask = hasRealKey(input)
    ? ""
    : `\n- **API key:** this file has no key. Ask the human for the project's Android API key, or for the \`${ANDROID_CONFIG_FILE_NAME}\` file (dashboard → project → Settings → Apps → Android).`;
  return `## Task 0: Look at the project first (no changes yet)

Review the whole project before you change anything, and write down:
- The **app module** (plugin \`com.android.application\`) whose \`applicationId\` is \`${oneLine(input.appIdentifier)}\`. This file calls its folder \`app/\`; use the real name. Note flavors and build types with an \`applicationIdSuffix\`.
- Whether its build file is Kotlin (\`build.gradle.kts\`) or Groovy (\`build.gradle\`), and if release builds are shrunk (\`minifyEnabled\`).
- The \`Application\` class (\`android:name\` in the manifest), if there is one, and whether the app runs in several processes (\`android:process\`). The SDK runs only in the main process.
- The two SDK files \`${ANDROID_SDK_FILE_NAME}\` and \`${ANDROID_GRADLE_SCRIPT_NAME}\`. If they are nowhere in the project, ask the human for them.
- **Every OkHttp client:** \`OkHttpClient(\`, \`OkHttpClient.Builder\`, \`.newBuilder()\`, Hilt / Dagger / Koin modules, Retrofit, Apollo, Coil, Glide's OkHttp integration, Ktor's OkHttp engine. Also list network calls that do **not** use OkHttp (HttpURLConnection, Volley's default stack, Cronet, WebView): these cannot be captured.
- Other crash reporters (Firebase Crashlytics, Sentry). They can stay; the SDK works next to them.
- \`git status\`. If there are uncommitted changes, tell the human before you start, so your changes are easy to review.${keyTask}

Then build an **inventory** (you need it for Tasks 3 and 5 and the final report):
- **Screens:** every Activity, Fragment, Compose destination, dialog and bottom sheet the user can reach.
- **User flow (every app does this differently, so trace it in the code, do not assume):** the type(s) that hold the logged-in user, and every place where that user is
  - **created** (signup / first login response parsed into the model),
  - **updated** (profile edit, email change, token refresh or "get profile" call that returns new user data, account merge, guest upgraded to a real account),
  - **saved** (DataStore, SharedPreferences, Room, a session manager, a repository),
  - **restored** at launch (and whether that is instant or needs a suspend call),
  - **cleared** (logout, account deletion, token expiry, forced sign-out).
  For each one write the file and function. Find where the user's **id**, **email** and **login method** come from.
- **Login, signup and logout:** every path (email/password, OTP, Google, Facebook, guest, auto-login, token expiry) and where each one succeeds or fails.
- **Payments and purchases:** Google Play Billing (\`BillingClient\`), RevenueCat or similar, and any gateway or web payment (Razorpay, Stripe, PayU, ...). Note every paywall, product list, buy, restore, and \`PurchasesUpdatedListener\`.
- **SDK switch:** does the app already have a per-user switch it can use to decide whether the SDK runs (remote config, a server flag in the user or config response)? Note where the value arrives. If there is none, the SDK runs for everybody.
- **Logging:** \`Log\`, Timber, \`println\`, or the app's own logger class.
- **Video player:** every Media3 \`ExoPlayer\` (also inside a service or a third-party SDK), the old \`com.google.android.exoplayer2\` package, \`MediaPlayer\` or \`VideoView\`, and the app's own audio, subtitle and quality menus.

Then run the security check from rule 6.`;
}

function addSdkSection(): string {
  return `## Task 1: Add the SDK

1. Put \`${ANDROID_SDK_FILE_NAME}\` in \`app/libs/\`, and \`${ANDROID_GRADLE_SCRIPT_NAME}\` in \`app/\`, next to the build file. If \`.gitignore\` ignores \`*.aar\` or \`libs/\`, tell the human.
2. In the app module's build file:

\`build.gradle.kts\`:

${fence("kotlin", androidGradleCode)}

\`build.gradle\`:

${fence("groovy", androidGroovyGradleCode)}

- Several modules use the SDK (for example a \`network\` module holds the OkHttp client): give those modules \`compileOnly(files(...))\` with the same file. Only the app module gets \`implementation\`.
- The human gave you the SDK's **source folder** instead: add it as a module (\`include(":sdk")\` with its \`projectDir\` in \`settings.gradle\`) and use \`implementation(project(":sdk"))\`.

Requirements: \`minSdk\` 24, \`compileSdk\` 34 or newer, OkHttp 4 or newer, Media3 for the player part. The SDK adds no library to the app. ProGuard/R8 rules are inside the \`.aar\`; add none.
The Internet permission is needed (\`android.permission.INTERNET\`); almost every app has it.

Check: \`./gradlew :app:assembleDebug\` succeeds.`;
}

function configSection(input: AiGuideSource): string {
  const values = hasRealKey(input) ? input : { apiKey: API_KEY_PLACEHOLDER, baseUrl: input.baseUrl };
  const replaceNote = hasRealKey(input)
    ? ""
    : `\nReplace \`${API_KEY_PLACEHOLDER}\` with the key the human gives you (or use their downloaded file as is).\n`;
  return `## Task 2: Add ${ANDROID_CONFIG_FILE_NAME}

Create \`app/src/main/assets/${ANDROID_CONFIG_FILE_NAME}\` (make the \`assets\` folder if there is none) with exactly this content:

${fence("json", androidConfig(values).trim())}
${replaceNote}
Commit it with the app. If a \`.gitignore\` line ignores it, remove that one line. The SDK reads it when the app starts, and the Gradle script reads it for uploads.
A build type or flavor can have its own file in \`app/src/<name>/assets/\`, for example a separate project for debug builds.`;
}

function startSection(): string {
  return `## Task 3: Start the SDK when the app launches

Call \`APIObservability.start(this)\` in \`onCreate\` of the app's \`Application\` class, right after \`super.onCreate()\` and before the app builds its network client. Keep everything already in it. If the app has no \`Application\` class, create one and set \`android:name\` in the manifest:

${fence("kotlin", androidStartCode)}

It returns at once and reads the key from Task 2. Do not call it from an Activity.

**The app decides per user whether the SDK runs.** Not started means nothing is captured or sent; started means everything.
- No switch in the app (Task 0): keep \`isSdkEnabled = true\` and tell the human that this is the place for their own check.
- A switch exists: use its **last saved value** (false if the app never got one). When a new value arrives, call \`APIObservability.start(context)\` or \`APIObservability.stop()\`. Never make app launch wait for it.
- Do **not** set \`debugEvents = true\`. Such events are not counted in Analytics. To watch events live, the human switches **Debug** on for the user in the dashboard.

**The user's identity is mandatory, and it must follow this app's own user flow from Task 0.**

${fence("kotlin", androidUserCode)}

- **One place is best.** If every created, updated, restored and cleared user passes through one spot (a session manager, a user repository, a \`StateFlow<User?>\`), call \`setUser\` there once, so no path can be missed.
- **Otherwise** call it at every created, updated and cleared point on your map, right after the app has parsed **and saved** the user.
- The SDK remembers the user across app starts, also while it is off. Still call \`setUser\` when the app restores its user, so people who were logged in **before** this update get their id too.
- **Cleared** (logout, deletion, expiry): \`setUser(null)\` on every one of these paths, or new data lands under the user who logged out.
- Use the app's real field names, never placeholders. If the email or login method is not in the model, use the value the app already has at that point, or leave it out and say so in the report.
- \`loginType\` is a short lowercase word: \`email\`, \`otp\`, \`google\`, \`facebook\`, \`guest\`.
- \`setUser\` is safe on any thread.`;
}

function apiLogsSection(): string {
  return `## Task 4: Capture API requests

Add the interceptor to **every** OkHttp client from Task 0, as the **last** \`addInterceptor\` (not \`addNetworkInterceptor\`):

${fence("kotlin", androidInterceptorCode)}

- A client made with \`existingClient.newBuilder()\` already has it: do not add it twice.
- Ktor (OkHttp engine): \`HttpClient(OkHttp) { engine { addInterceptor(APIObservabilityInterceptor()) } }\`.
- Skip clients that only load images or video files, and say so in the report.
- Keep every other setting of the client exactly as it was, also timeouts, certificate pinning and the order of the other interceptors.
- Passwords, tokens, cookies and authorization headers are masked before anything is saved. Add names only if the app uses its own (for example a header \`x-session\`): \`APIObservabilityConfig().apply { sensitiveHeaders += "x-session" }\`, passed to \`start\`.`;
}

function analyticsSection(): string {
  return `## Task 5: Analytics (every screen, login, payment, purchase and player event)

Already on after Task 3: \`app_open\`, sessions and Activity screens are tracked automatically.
Send custom events like this:

${fence("kotlin", androidEventCode)}

Event and parameter names: letters, digits and \`_\`, start with a letter, max 40 characters. Values: \`String\`, \`Int\`, \`Long\`,
\`Double\`, \`Float\`, \`Boolean\` only. Leave a parameter out when its value is missing; never send placeholders.
Add the screen name where the user did the action as \`screen\` when it is easy to know.

### 5a. Screens
- **Navigation Compose:** one listener covers every destination:

${fence("kotlin", androidNavigationCode)}

- **Compose without Navigation, dialogs and bottom sheets:** in each one:

${fence("kotlin", androidScreenCode)}

- **Fragments** are not tracked automatically: \`APIAnalytics.logScreen("Cart")\` in \`onResume\`, or once in a shared base Fragment.
- **One Activity that only hosts Compose or Fragments** would also be logged as a screen. That is harmless; say it in the report.

### 5b. Login, signup and logout
| Event | When | Parameters |
|---|---|---|
| \`login_started\` | user taps login / starts a login method | \`method\` |
| \`login_success\` | login succeeded (right after \`setUser\`) | \`method\`, \`is_new_user\` if known |
| \`login_failed\` | login failed | \`method\`, \`error_code\`, \`error_reason\` (short, no personal data) |
| \`signup_started\` / \`signup_success\` / \`signup_failed\` | same for signup | same as login |
| \`otp_requested\` / \`otp_verified\` / \`otp_failed\` | only if the app uses OTP | \`method\` (never the OTP itself) |
| \`logout\` | user logs out, or the session expires. Log it **before** \`setUser(null)\` | \`reason\`: \`user\`, \`expired\` or \`deleted\` |

\`method\` is the same word as \`loginType\` in Task 3.

${purchasesSection()}

${playerSection()}

### 5e. Handled errors
Where the app already catches errors (network, parsing, purchase, player), also call \`APIAnalytics.logError(error, context = "checkout")\`. Never log a \`CancellationException\`.

### 5f. Logs (Realtime and Saved logs)
- Everything the app writes to Logcat (\`Log\`, Timber, \`println\`) is captured automatically. Do not change it.
- Release builds often write no logs (Timber plants no tree, R8 removes \`Log\` calls). If the app has one central logger class, add one line there that calls \`APILog.debug\`, \`.info\`, \`.warning\` or \`.error\`, **only for builds where the line does not go to Logcat**, or it appears twice.
- API calls, events, screens, player states and crashes are added to the same list by the SDK. Do not log them again.
- Never log inside a tight loop or per video frame.`;
}

function purchasesSection(): string {
  return `### 5c. Payments and purchases
Log every step of every in-app purchase, subscription and other payment path from your inventory.

| Event | When |
|---|---|
| \`paywall_viewed\` | a paywall, plan list or store screen is shown (\`products_shown\`: product IDs joined with commas) |
| \`product_selected\` | the user picks a product or plan |
| \`purchase_started\` | \`launchBillingFlow\` returned \`OK\`, or the payment flow is opened |
| \`purchase_success\` | \`PurchaseState.PURCHASED\`, after the app verified it (or the gateway confirmed) |
| \`purchase_failed\` | any other response code (\`error_code\`, \`error_reason\`: the \`debugMessage\`) |
| \`purchase_cancelled\` | \`BillingResponseCode.USER_CANCELED\`, gateway cancel |
| \`purchase_pending\` | \`PurchaseState.PENDING\` |
| \`restore_started\` / \`restore_success\` / \`restore_failed\` | the user restores purchases (\`queryPurchasesAsync\`), with \`restored_count\` |
| \`subscription_renewed\` / \`subscription_changed\` / \`subscription_expired\` / \`subscription_refunded\` | only if the app already learns this from its own server or a status check |
| \`payment_started\` / \`payment_success\` / \`payment_failed\` / \`payment_cancelled\` | payments outside Google Play (Razorpay, Stripe, ...), with \`gateway\` and \`order_id\` |

Parameters (send all that the code can read; Play Billing names in brackets):
- \`product_id\` (\`productDetails.productId\`), \`product_name\` (\`name\`), \`product_type\` (\`productType\`: \`inapp\` or \`subs\`)
- \`price\` (\`priceAmountMicros / 1_000_000.0\`), \`price_display\` (\`formattedPrice\`), \`currency\` (\`priceCurrencyCode\`). Products: \`oneTimePurchaseOfferDetails\`; subscriptions: the pricing phases of the chosen \`subscriptionOfferDetails\` entry
- \`storefront\`: the Play country (\`getBillingConfigAsync\` → \`countryCode\`), only if the installed Billing version has it
- \`subscription_period\` (\`billingPeriod\`, e.g. \`P1M\`), \`base_plan_id\`, \`offer_id\`, \`is_trial\` (a phase with price 0)
- \`quantity\`, \`transaction_id\` (\`purchase.orderId\`), \`payment_method_type\` (\`google_play\`, \`card\`, \`upi\`, \`wallet\`: the type only)
- \`error_code\`, \`error_reason\` on failures, \`screen\` where it started

Never send card numbers, CVV, expiry, bank details, \`purchaseToken\`, \`originalJson\`, signatures, billing names or addresses.`;
}

function playerSection(): string {
  return `### 5d. Video player
One line per Media3 player, right after it is built. It reports startup time, buffering, watch time, seeks and errors on the user's **Player Observer** page:

${fence("kotlin", androidPlayerCode)}

1. **Name every playback** with \`setMediaId\` and a title, as above. Keep the MediaItem's other settings (DRM, subtitles, ads).
2. **Manifest details** (only if the app plays HLS with \`media3-exoplayer-hls\`): add the class below and call \`PlayerAnalytics.attach(player)\` after \`APIPlayerObserver.attach(player)\`. It reads the audio tracks, subtitles and qualities from the manifest that the player already loaded.
3. **Changes and actions:** log these where the app's own code does them (button actions, menu selections, listeners it already has):

| Event | Parameters |
|---|---|
| \`player_play\`, \`player_pause\`, \`player_resume\`, \`player_complete\`, \`player_exit\` | \`content_id\`, \`position_sec\` |
| \`player_seek\` | \`content_id\`, \`from_sec\`, \`to_sec\` |
| \`player_error\` | \`content_id\`, \`error_code\` (\`error.errorCode\`), \`error_reason\` (\`error.errorCodeName\`) |
| \`player_audio_changed\` | \`content_id\`, \`from\`, \`to\` (track names) |
| \`player_subtitle_changed\` | \`content_id\`, \`from\`, \`to\` (\`off\` when turned off) |
| \`player_quality_changed\` | \`content_id\`, \`from\`, \`to\`, \`mode\` (\`manual\` from the app's menu, \`auto\` from adaptive streaming), \`bitrate_kbps\` |
| \`player_speed_changed\` | \`content_id\`, \`rate\` |
| \`player_pip_started\` / \`player_pip_stopped\`, \`player_cast_started\` / \`player_cast_stopped\`, \`player_fullscreen\` | \`content_id\` (only if the app has these) |

- Audio, subtitle and automatic quality changes: \`Player.Listener.onTracksChanged\` and \`onVideoSizeChanged\`. Log only when the value really changed.
- Read the player only on its own thread. \`player.release()\` ends the SDK's observation; nothing to remove.
- \`MediaPlayer\`, \`VideoView\`, the old \`com.google.android.exoplayer2\` and players hidden inside another SDK cannot be observed: log the events from the table by hand and say so in the report.

${fence("kotlin", androidPlayerAnalyticsCode)}`;
}

function crashesSection(): string {
  return `## Task 6: Crash reports with class, file and line

Crash reporting is already on after Task 3: a crash is saved on the phone and sent the next time the app opens.
Debug builds are readable as they are. Shrunk release builds need their \`mapping.txt\`, which the Gradle script from Task 1 uploads after every \`assembleRelease\` and \`bundleRelease\`.

1. Check that the app's own ProGuard rules do not remove line numbers. If they have \`-renamesourcefileattribute\`, it can stay.
2. Add a test crash button to a screen the human can reach, only in debug builds (\`buildFeatures { buildConfig = true }\` if \`BuildConfig\` is missing):

${fence("kotlin", androidCrashTestCode)}

Crashes in native (C/C++) code are not reported. ANRs are not crashes: frozen screens appear under Performance.`;
}

function performanceSection(): string {
  return `## Task 7: Performance monitoring

Nothing to add: \`trackPerformance\` is on by default (memory, CPU and battery samples, frozen screens, peaks, leaked Activities).`;
}

function sourceSection(input: AiGuideSource): string {
  const switchState = input.sourceUploadEnabled
    ? "**on** for this project, so uploads will be accepted."
    : "**off** for this project. Tell the human in your report to turn on *Upload source code* in the dashboard (project → Settings). Until then the script only prints that it is off, which is harmless.";
  return `## Task 8: Source code snippets and AI fix suggestions

Nothing to add: the Gradle script also uploads the app's \`.kt\` and \`.java\` files, so crash and performance pages show the code around the problem.
Build folders, tests and files that look like they hold a secret are skipped. The "Upload source code" switch is currently ${switchState}

Optional: a \`.obsignore\` file in the project folder (next to \`settings.gradle\`) lists more paths never to upload:

${fence("text", androidObsignoreExample)}`;
}

function releaseSection(): string {
  return `## Task 9: Release Monitor

Nothing to add. Every \`assembleRelease\` or \`bundleRelease\` reports the version, version code and last git commit to the dashboard's Releases page.
On a build server without the config file, set the environment variables \`APIOBS_API_KEY\` and \`APIOBS_URL\`.`;
}

function verifySection(input: AiGuideSource): string {
  const keyForCurl = hasRealKey(input) ? input.apiKey : "<API key>";
  return `## Task 10: Verify (you run these)

1. Run the security check from rule 6 again on the final project.
2. \`./gradlew :app:assembleDebug\` and the app's existing unit tests succeed, with no new warnings from your changes.
3. \`./gradlew :app:assembleRelease\` succeeds (if the human's signing setup allows it) and prints lines starting with \`API Observability:\`. A \`warning: API Observability\` line says what was not uploaded and why.
4. Check: \`${ANDROID_CONFIG_FILE_NAME}\` is **not** ignored: \`git check-ignore -v <its path>\` prints nothing.
5. Check: the API key appears in no code: \`git grep -n "<first 12 characters of the key>" -- '*.kt' '*.java' '*.gradle' '*.kts' '*.xml'\` prints nothing.
6. Check the key and server with one test event. Expect \`HTTP 202\` and \`"inserted":1\` in the output:

${fence("sh", testEventCurl(`${input.baseUrl}/api/v1/analytics/events`, keyForCurl))}

   401 means the key does not belong to this server. The free server may sleep: if the first call times out, wait 60 seconds and retry once.
7. Coverage: compare your Task 0 inventory with your changes. Every screen is logged, every OkHttp client has the interceptor once, every login/signup/logout path calls \`setUser\` and logs its events, every payment and purchase path logs every step, and every player is attached. Fix any gap before the report.
8. Safety: search your added code for \`!!\`, \`runBlocking\` and \`throw\` (outside the test crash button). There must be none.

## Task 11: Steps for the human (print these in your report)

1. Run the app on an emulator or phone and make one API call. In the dashboard open the project, switch to **Android**, then open the user (a guest is shown by device ID). Logcat lines and API calls appear under **Realtime logs** in about 3 seconds, the full request under **Logs** in about 10 seconds, and \`app_open\` under **Analytics** in up to 30 seconds (press Refresh).
2. Log in. The users list now has your user ID with the email, and new data lands there. Log out: new data lands under **Guest**.
3. Open the user's **Debug view** and switch **Debug** on. Do a few actions: the events appear live. Switch it off again.
4. Play a video and leave the player: it appears under **Player Observer**.
5. Make a test purchase with a license tester (and cancel one): the \`purchase_*\` events show the product, price and currency.
6. Tap **Test crash**, then open the app again. The crash appears under **Crashes** with file and line.
7. Build a release (\`./gradlew assembleRelease\`): it appears on the **Releases** page, and its mapping file under project → **Settings**.

## Final report (your last message)

- Files added and changed (one line each, with why).
- Results of every check in Task 10.
- What the human still has to do (Task 11, plus turning on source upload if it is off).
- The Task 0 inventory, and for each item what you added: the user-flow map (created / updated / saved / restored / cleared, each with file and function) and where \`setUser\` is called for each, every OkHttp client, every screen name, and every event with the file and function that sends it.
- Where the SDK switch comes from, how the app writes logs, and every existing log line that prints a secret.
- Anything you skipped or that cannot be captured (WebView, HttpURLConnection, native code, other players), and why.`;
}

function troubleshootingSection(): string {
  return `## Troubleshooting

Set \`logToConsole = true\` in \`APIObservabilityConfig\` and filter Logcat by the tag \`APIObservability\`.

| Symptom | Cause and fix |
|---|---|
| Nothing at all arrives | \`APIObservability.start\` is not called: check \`android:name\` in the manifest. Or the config file is not in \`src/main/assets/\` (Logcat says so). |
| \`HTTP 401\` in Logcat | The key does not match the server in \`${ANDROID_CONFIG_FILE_NAME}\`. Download the file from project Settings again. |
| Nothing arrives from \`http://\` servers | Android blocks unencrypted traffic by default: use the \`https://\` address of the server. |
| Requests from one client are missing | That client has no \`APIObservabilityInterceptor\` (Task 4), or does not use OkHttp. |
| A request header is missing in the log | The interceptor is not the last one. |
| Crash waits for a mapping file | That build's \`mapping.txt\` was not uploaded: look for \`API Observability\` in the output of the release build. |
| No user id or email | \`setUser\` is not called on that login path (Task 3). |
| Data lands under the old user after logout | \`setUser(null)\` is missing on that path (Task 3). |
| Events are in the Debug view but Analytics shows 0 | \`debugEvents\` is \`true\`: remove it and use the dashboard's **Debug** switch. |
| Compose screens are missing | Only Activities are automatic: add \`logScreen\` (Task 5a). |
| \`Duplicate class com.apiobservability\` | Two modules use \`implementation\` for the \`.aar\`: use \`compileOnly\` everywhere except the app module. |`;
}

/** Builds the full Markdown file. Same input always gives the same text. */
export function buildAndroidAiGuide(input: AiGuideSource): string {
  const sections = [
    headerSection(input),
    rulesSection(),
    discoverSection(input),
    addSdkSection(),
    configSection(input),
    startSection(),
    apiLogsSection(),
    analyticsSection(),
    crashesSection(),
    performanceSection(),
    sourceSection(input),
    releaseSection(),
    verifySection(input),
    troubleshootingSection(),
  ];
  return sections.join("\n\n") + "\n";
}
