import {
  API_KEY_PLACEHOLDER,
  analyticsUrl,
  crashTestCode,
  customSessionCode,
  INFO_PLIST_FILE_NAME,
  infoPlist,
  monitoringUrl,
  obsignoreExample,
  SDK_REPOSITORY_URL,
  type GuideValues,
} from "./guide-snippets";

/**
 * Builds AI_SETUP.md: a Markdown file a developer gives to an AI coding agent
 * (Claude Code, Codex, Cursor, ...) so it integrates the iOS SDK end to end.
 *
 * Plain functions with no React, like guide-snippets.ts, so the exact text is
 * unit tested. Code that also appears on the Docs page is reused from
 * guide-snippets.ts, so the two never disagree.
 */

/** Bump when the structure of the file changes, so a report can say which version an agent followed. */
export const AI_GUIDE_VERSION = 3;

export const AI_GUIDE_FILE_NAME = "APIObservability-AI-Setup.md";

/** The one line a developer pastes into their agent together with the file. */
export const AI_GUIDE_PROMPT =
  `Read ${AI_GUIDE_FILE_NAME} completely. Before you change anything, review this whole iOS project properly: every screen, ` +
  "login, signup and logout, payments and in-app purchases, the video player, and how the logged-in user's data is parsed and stored. " +
  "Then implement every task in the file fully and working, without missing any screen or event. Never add anything that can crash, " +
  "slow down or lag the app. Finish with the report the file asks for.";

/** Everything the guide needs: the project's values plus the current Settings switches. */
export interface AiGuideInput extends GuideValues {
  /** "Upload source code at archive" switch in project Settings. */
  sourceUploadEnabled: boolean;
  /** Shown in the header so an old file is easy to spot. */
  generatedAt: Date;
}

/** Keeps user-typed text (project name, bundle ID) on one line and out of code spans. */
export function oneLine(text: string): string {
  return text.replace(/[\r\n]+/g, " ").replace(/`/g, "'").trim();
}

export function hasRealKey(input: Pick<GuideValues, "apiKey">): boolean {
  return input.apiKey !== API_KEY_PLACEHOLDER && input.apiKey.trim() !== "";
}

export function fence(language: string, code: string): string {
  return "```" + language + "\n" + code + "\n```";
}

/** Run Script phase body. Works for the Swift package and falls back to a warning, never a failed build. */
export const aiRunScriptCode = `# APIObservability: uploads dSYMs in the background. Never fails the build.
SDK_SCRIPT="\${BUILD_DIR%/Build/*}/SourcePackages/checkouts/ApiobservailtyKitiOS/scripts/run-dsym-upload"
if [ -f "$SDK_SCRIPT" ]; then
  /bin/bash "$SDK_SCRIPT"
else
  echo "warning: APIObservability: $SDK_SCRIPT not found, dSYMs not uploaded"
fi`;

/** Archive post-action body: uploads source next to the dSYMs (reads the plist itself). */
export const aiSourcePostActionCode = `mkdir -p "$HOME/Library/Logs/APIObservability"
SDK_SCRIPT="\${BUILD_DIR%/Build/*}/SourcePackages/checkouts/ApiobservailtyKitiOS/scripts/upload-source.sh"
[ -f "$SDK_SCRIPT" ] && /bin/bash "$SDK_SCRIPT" > "$HOME/Library/Logs/APIObservability/source-upload.log" 2>&1
exit 0`;

/**
 * Swift file the agent adds to the app. The key is read from APIObservability-Info.plist
 * at runtime, so it is never hard-coded in Swift. The logged-in user's id, email and login
 * type go into APIObservabilityConfiguration, so every API log shows who made the call.
 */
export const observabilitySetupCode = `import Foundation
import UIKit
import APIObservabilityKit

/// The logged-in user, sent with every API log. Fill it from the app's own user model.
struct ObservabilityUser: Equatable {
    let id: String
    let email: String?
    /// How the user signed in, e.g. "email", "google", "apple", "otp", "guest".
    let loginType: String?
}

/// Starts and stops APIObservabilityKit: API request logs, analytics, crash reports, performance, player and logs.
/// The API key and server URL come from APIObservability-Info.plist, never from Swift code.
@MainActor
enum ObservabilitySetup {
    private static var currentUser: ObservabilityUser?
    private static var isRunning = false

    #if DEBUG
    private static let isDebugBuild = true
    #else
    private static let isDebugBuild = false
    #endif

    /// Call once, as early as possible during app launch, on the main thread.
    /// Pass the user who is already logged in (from the app's saved session), or nil for a guest.
    /// \`isEnabled\` is the app's own decision for this user: false = nothing is captured or sent.
    static func start(user: ObservabilityUser?, isEnabled: Bool) {
        currentUser = user
        setEnabled(isEnabled)
    }

    /// Turns the whole SDK on or off. Call it when the app's decision arrives or changes while the app runs.
    static func setEnabled(_ enabled: Bool) {
        if enabled {
            startSDK()
        } else if isRunning {
            isRunning = false
            APIAnalytics.shared.stop()
            APIObservability.shared.stop()
        }
    }

    /// Call after login and signup succeed, after logout (nil), and when the user's email changes.
    /// The API log part keeps its user until it is restarted, so it is restarted here.
    /// Logs already captured are kept and still uploaded. While the SDK is off, it only remembers the user.
    static func setUser(_ user: ObservabilityUser?) {
        guard user != currentUser else { return }
        currentUser = user
        guard isRunning, let config = readConfig() else { return }
        APIObservability.shared.stop()
        APIObservability.shared.start(configuration: logsConfiguration(config, user: user))
        APIAnalytics.shared.setUserId(user?.id)
    }

    private static func startSDK() {
        guard !isRunning else { return }
        guard let config = readConfig() else {
            // A missing or incomplete plist must never crash the app: monitoring is skipped.
            print("APIObservability: APIObservability-Info.plist missing or incomplete, SDK not started")
            return
        }
        isRunning = true
        APIObservability.shared.start(configuration: logsConfiguration(config, user: currentUser))
        APIAnalytics.shared.setUserId(currentUser?.id)

        var analytics = APIAnalyticsConfiguration(
            apiKey: config.apiKey,
            endpoint: config.baseURL.appendingPathComponent("api/v1/analytics/events"),
            logUploads: isDebugBuild
        )
        analytics.performanceProfiling = isDebugBuild  // never in App Store builds
        APIAnalytics.shared.start(configuration: analytics)
    }

    private static func logsConfiguration(
        _ config: (apiKey: String, baseURL: URL),
        user: ObservabilityUser?
    ) -> APIObservabilityConfiguration {
        APIObservabilityConfiguration(
            monitoringURL: config.baseURL.appendingPathComponent("api/v1/monitoring/logs"),
            apikey: config.apiKey,
            appUserId: user?.id,
            appUserEmail: user?.email,
            logintype: user?.loginType,
            deviceId: UIDevice.current.identifierForVendor?.uuidString,
            logToConsole: isDebugBuild
        )
    }

    /// Reads API_KEY and BASE_URL from the plist. Returns nil when the file or a value is missing.
    private static func readConfig() -> (apiKey: String, baseURL: URL)? {
        guard let fileURL = Bundle.main.url(forResource: "APIObservability-Info", withExtension: "plist"),
              let values = NSDictionary(contentsOf: fileURL),
              let apiKey = values["API_KEY"] as? String, !apiKey.isEmpty,
              let baseURLText = values["BASE_URL"] as? String,
              let baseURL = URL(string: baseURLText) else {
            return nil
        }
        return (apiKey, baseURL)
    }
}`;

/**
 * Swift file for the player. Audio, subtitle and quality options come from the stream's
 * manifest through AVFoundation, which loads it anyway, so there is no extra download.
 */
export const playerAnalyticsCode = `import AVFoundation
import APIObservabilityKit

/// Sends the stream's audio, subtitle and video quality options (read from the HLS manifest)
/// as one analytics event. Runs off the main thread, skips anything that fails,
/// and never changes the player.
enum PlayerAnalytics {

    /// Call once for every new AVPlayerItem (after creating it, or after replaceCurrentItem).
    static func logManifestDetails(for item: AVPlayerItem, contentId: String?) {
        guard let asset = item.asset as? AVURLAsset else { return }
        Task.detached(priority: .utility) {
            var parameters: [String: Any] = ["content_id": contentId ?? "unknown"]
            if let audio = try? await asset.loadMediaSelectionGroup(for: .audible) {
                parameters["audio_tracks"] = PlayerAnalytics.listText(audio.options.map { $0.displayName })
                parameters["audio_track_count"] = audio.options.count
            }
            if let subtitles = try? await asset.loadMediaSelectionGroup(for: .legible) {
                parameters["subtitle_tracks"] = PlayerAnalytics.listText(subtitles.options.map { $0.displayName })
                parameters["subtitle_count"] = subtitles.options.count
            }
            if let variants = try? await asset.load(.variants) {
                parameters["video_qualities"] = PlayerAnalytics.listText(variants.map(PlayerAnalytics.qualityText))
                parameters["quality_count"] = variants.count
            }
            APIAnalytics.shared.logEvent("player_manifest_loaded", parameters: parameters)
        }
    }

    /// Text like "1080p 5000kbps" for one variant. Missing parts are left out.
    static func qualityText(_ variant: AVAssetVariant) -> String {
        var parts: [String] = []
        if let size = variant.videoAttributes?.presentationSize, size.height > 0 {
            parts.append("\\(Int(size.height))p")
        }
        if let bitRate = variant.peakBitRate ?? variant.averageBitRate {
            parts.append("\\(Int(bitRate / 1000))kbps")
        }
        return parts.isEmpty ? "audio only" : parts.joined(separator: " ")
    }

    /// Event values are single strings, so lists are joined and kept short.
    static func listText(_ names: [String]) -> String {
        String(names.joined(separator: ", ").prefix(500))
    }
}`;

function headerSection(input: AiGuideInput): string {
  const keyLine = hasRealKey(input)
    ? "filled in below (it lives in the plist, which is committed with the app)"
    : `not included. Ask the human for it, or for the ${INFO_PLIST_FILE_NAME} they downloaded from project Settings`;
  return `# APIObservability iOS SDK: setup guide for AI coding agents

> **For the AI agent.** This file tells you how to add the APIObservability iOS SDK to this app, end to end.
> Read the whole file first, then do the tasks in order. Work in small steps and build after each task.
> **For the developer.** Give this file to your agent (Claude Code, Codex, Cursor, ...) with this prompt:
> "${AI_GUIDE_PROMPT}"

| Value | |
|---|---|
| Project | ${oneLine(input.projectName)} |
| Bundle ID | \`${oneLine(input.bundleId)}\` |
| Server (BASE_URL) | \`${input.baseUrl}\` |
| API key | ${keyLine} |
| SDK package | \`${SDK_REPOSITORY_URL}\` (branch \`main\`) |
| Generated | ${input.generatedAt.toISOString().slice(0, 10)} · guide version ${AI_GUIDE_VERSION} |

What the app gets: every API request logged with the logged-in user's id and email (sensitive headers masked), analytics for
every screen, login, signup, payment, purchase and video player action, crash reports with file:line, performance monitoring
(memory, CPU, hangs, leaks), live and saved logs per user (including \`print\`), source snippets and AI fix suggestions on issues, and every Archive listed in the Release Monitor.`;
}

function rulesSection(): string {
  return `## Rules for the agent (follow all of them)

**Most important: the app must never crash, slow down or lag because of this work, and monitoring must keep working.**
- No force unwraps (\`!\`), \`try!\` or \`fatalError\` in anything you add (the only exception is the \`#if DEBUG\` test crash button in Task 6). If a value is missing, skip the event and carry on.
- Never block the main thread: no waiting, no synchronous network or disk work. The SDK already sends everything in the background.
- Never call an SDK method in a tight loop or per video frame. Log an event once per user action or state change.
- An analytics call must never change what the app does: same navigation, same requests, same player and purchase behaviour.

1. **Additive changes only.** Never delete, rename or rewrite existing code, targets, schemes, build phases or build settings except the ones this file names.
2. Do **not** change signing, team, bundle ID, version numbers or the deployment target. If the app target's iOS deployment target is **below 17.6**, stop and ask the human.
3. The API key goes **only** in \`${INFO_PLIST_FILE_NAME}\`, which is committed with the app (do **not** add it to \`.gitignore\`). Never write the key in Swift, xcconfig or scripts. If the app's repository is **public**, stop and ask the human first: the plist holds the key.
4. Keep the SDK's default masking of sensitive headers and body keys (authorization, cookie, password, token, ...). Never turn it off. Never put passwords, OTPs, tokens, card numbers, CVV, receipts or signed transactions in any event.
   The same is true for \`print\`, \`NSLog\` and \`APILog\`: these lines are uploaded. The SDK hides secrets by pattern, which cannot catch everything. List every existing line that prints a secret in your report; do not add new ones.
5. Test-only code (the test crash button) must be inside \`#if DEBUG\`.
6. Only add the build scripts this file gives you. **Security check:** before your first build, look at every Run Script phase and Build Rule of the app target. If one downloads and runs remote code (for example \`curl ... | sh\`, or \`sh -c "\${SOME_VARIABLE}"\` with a long encoded build setting), **do not build**. Stop and warn the human.
7. Ask the human only for what Task 0 says may be missing. Everything else is in this file.
8. If a build fails twice with the same error, stop and report the error instead of trying random changes.
9. If the project is generated by **Tuist** or **XcodeGen**, make every project change in its manifest (\`Project.swift\` / \`project.yml\`), not in \`project.pbxproj\`.
10. Before editing \`project.pbxproj\`, copy it to \`project.pbxproj.backup\`. After each edit run \`plutil -lint\` on it and \`xcodebuild -list\` on the project. Delete the backup at the end if both pass.
11. **Complete, not partial.** Every screen, every login/signup/logout path, every payment and purchase path and every player action you found in Task 0 must be covered. Do not stop at examples or "main" screens.`;
}

function discoverSection(input: AiGuideInput): string {
  const keyTask = hasRealKey(input)
    ? ""
    : `\n- **API key:** this file has no key. Ask the human for the project API key (dashboard → project → Settings → View API key), or for the \`${INFO_PLIST_FILE_NAME}\` file they downloaded there.`;
  return `## Task 0: Look at the project first (no changes yet)

Review the whole project before you change anything, and write down:
- The \`.xcworkspace\` (if any) and \`.xcodeproj\`, and the **app target** whose bundle ID is \`${oneLine(input.bundleId)}\`.
- The app entry point: a SwiftUI \`@main\` struct conforming to \`App\`, or a UIKit \`AppDelegate\`. An Objective-C AppDelegate is fine too (see Task 3).
- How dependencies are managed: Swift Package Manager, CocoaPods, Carthage, Tuist or XcodeGen.
- Every place that creates its own \`URLSessionConfiguration\` / \`URLSession(configuration:)\`, and any Alamofire \`Session(configuration:)\` or Moya provider.
- Other crash reporters (Firebase Crashlytics, Sentry). They can stay; the SDK works next to them.
- \`git status\`. If there are uncommitted changes, tell the human before you start, so your changes are easy to review.${keyTask}

Then build an **inventory** (you need it for Tasks 3 and 5 and the final report):
- **Screens:** every SwiftUI view and UIKit view controller the user can reach (tabs, pushed screens, sheets, full-screen covers, onboarding).
- **User flow (every app does this differently, so trace it in the code, do not assume):** the type(s) that hold the logged-in user, and every place where that user is
  - **created** (signup / first login response parsed into the model),
  - **updated** (profile edit, email change, token refresh or "get profile" call that returns new user data, account merge, guest upgraded to a real account),
  - **saved** (Keychain, UserDefaults, a file, Core Data / SwiftData, a session manager, a shared store),
  - **restored** at launch (and whether that is instant or needs an async call),
  - **cleared** (logout, account deletion, token expiry, forced sign-out).
  For each one write the file and function. Find where the user's **id**, **email** and **login method** come from (field names, nested objects, or a separate call).
- **Login, signup and logout:** every path (email/password, OTP, Google, Apple, Facebook, guest, auto-login, token expiry) and where each one succeeds or fails.
- **Payments and purchases:** StoreKit 2 (\`Product\`, \`Transaction\`), StoreKit 1 (\`SKPaymentQueue\`), RevenueCat or similar, and any web or gateway payment (Razorpay, Stripe, PayU, ...). Note every paywall, product list, buy, restore, and \`Transaction.updates\` listener.
- **SDK switch:** does the app already have a per-user switch it can use to decide whether the SDK runs (remote config, a server flag in the user or config response, a silent push)? Note where the value arrives. If there is none, the SDK runs for everybody.
- **Logging:** how the app writes logs: \`print\`, \`NSLog\`, \`Logger\` / \`os_log\`, or its own logger class.
- **Video player:** every \`AVPlayer\` / \`AVQueuePlayer\` / \`AVPlayerViewController\` or custom player, and the app's own audio, subtitle and quality menus.

Then run the security check from rule 6.`;
}

function addSdkSection(): string {
  return `## Task 1: Add the SDK (Swift Package)

Add the package \`${SDK_REPOSITORY_URL}\`, **branch \`main\`**, and link the library product \`APIObservabilityKit\` to the app target only.

- **Tuist / XcodeGen:** add it to the manifest's packages and the app target's dependencies, then regenerate.
- **Plain Xcode project:** add an \`XCRemoteSwiftPackageReference\` (repositoryURL above, requirement \`kind = branch; branch = main;\`), an \`XCSwiftPackageProductDependency\` for \`APIObservabilityKit\`, add it to the app target's \`packageProductDependencies\`, and add a \`PBXBuildFile\` with \`productRef\` to the app target's Frameworks build phase. Follow rule 10.
- If the human says the SDK is already on this Mac, add that folder as a **local package** instead (\`XCLocalSwiftPackageReference\`) and use its path in Tasks 6 and 8 instead of the SourcePackages path.
- If you cannot edit the project file safely, stop and give the human these clicks: *File → Add Package Dependencies… → paste the URL → Dependency Rule: Branch \`main\` → Add Package → tick APIObservabilityKit for the app target.* Continue when they confirm.

Check: \`xcodebuild -resolvePackageDependencies\` (with \`-workspace\` or \`-project\`) finishes without errors.

Requirements: iOS 17.6+, Xcode 16.3+, Swift. The SDK has no third-party dependencies.`;
}

function plistSection(input: AiGuideInput): string {
  const plistValues = hasRealKey(input) ? input : { apiKey: API_KEY_PLACEHOLDER, baseUrl: input.baseUrl };
  const replaceNote = hasRealKey(input) ? "" : `\nReplace \`${API_KEY_PLACEHOLDER}\` with the key the human gives you (or use their downloaded file as is).`;
  return `## Task 2: Add ${INFO_PLIST_FILE_NAME}

Create \`${INFO_PLIST_FILE_NAME}\` next to the app's \`Info.plist\` with exactly this content:

${fence("xml", infoPlist(plistValues))}
${replaceNote}
1. Add the file to the **app target** so it is copied into the app bundle (Copy Bundle Resources). It is **not** the app's Info.plist: never set it as \`INFOPLIST_FILE\`.
2. Commit it with the app. If a \`.gitignore\` line ignores \`${INFO_PLIST_FILE_NAME}\`, remove that one line so the file is tracked.

Both the app (Task 3) and the build scripts (Tasks 6 and 8) read the key and server URL from this file.`;
}

function startSection(input: AiGuideInput): string {
  return `## Task 3: Start the SDK when the app launches

Add a new Swift file \`ObservabilitySetup.swift\` to the app target:

${fence("swift", observabilitySetupCode)}

Call \`ObservabilitySetup.start(user:isEnabled:)\` **once**, as early as possible:
- **SwiftUI:** in the \`init()\` of the \`@main\` App struct (add an \`init()\` if there is none; keep everything already in it).
- **UIKit:** first line of \`application(_:didFinishLaunchingWithOptions:)\` in the AppDelegate.
- **Objective-C AppDelegate:** add an \`@objc final class ObservabilityBridge: NSObject\` with \`@MainActor @objc\` static methods that build an \`ObservabilityUser\` from plain strings and call \`start(user:isEnabled:)\` / \`setEnabled(_:)\` / \`setUser(_:)\`, then call them from Objective-C (import the generated \`<Module>-Swift.h\`).

Call it before any networking code creates a URLSession. It must not run more than once.

**The app decides per user whether the SDK runs.** OFF means nothing is captured or sent; ON means everything.
- No switch in the app (Task 0): add \`static let isSDKEnabled = true\` next to the call, pass it as \`isEnabled\`, and tell the human that this is the place for their own check.
- A switch exists: pass its **last saved value** as \`isEnabled\` (false if the app never got one), and call \`ObservabilitySetup.setEnabled(_:)\` on the main thread whenever a new value arrives. Never make app launch wait for it.
- Never call \`APIObservability.shared.start\` or \`APIAnalytics.shared.start\` anywhere else: that would turn the SDK on for a user who has it off.
- Do **not** set \`analytics.debug = true\`. Such events are not counted in Analytics. To watch events live, the human switches **Debug** on for the user in the dashboard.

**The user's identity is mandatory, and it must follow this app's own user flow from Task 0.**
\`start(user:isEnabled:)\` and \`setUser(_:)\` above are only the two calls that send the user. Where to call them comes from your Task 0 user-flow map, not from this file:
- **One place is best.** If the app has one central spot that every created, updated, restored and cleared user passes through (a session manager, a user store, a \`currentUser\` property with \`didSet\`, a publisher), call \`setUser\` there once, so no path can be missed.
- **Otherwise** call \`setUser\` at every created, updated and cleared point on your map, right after the app has parsed **and saved** the user, so the SDK always gets the same user the app keeps.
- **At launch:** pass the restored user to \`start(user:isEnabled:)\` only if the app can read it instantly, the same way it already does. If restoring is async, pass \`nil\` and call \`setUser\` when the restore finishes. Never add a new wait to app launch.
- **Cleared** (logout, deletion, expiry): \`setUser(nil)\`. On the next launch \`start\` must get \`nil\` too, or new data lands under the user who logged out.
- Build \`ObservabilityUser\` with a small helper that maps the app's own user type (for example \`ObservabilityUser(appUser:)\`), using its real field names. Never use placeholders. If the email or login method is not in the model, use the value the app already has at that point (login screen, auth response), or \`nil\` if it truly has none, and say so in the report.
- \`loginType\` is a short lowercase word for the method: \`email\`, \`otp\`, \`google\`, \`apple\`, \`facebook\`, \`guest\`.
- Call \`setUser\` on the main thread (\`await MainActor.run { ... }\` or \`DispatchQueue.main.async\` from a background callback).

The endpoints used are \`${monitoringUrl(input)}\` (API logs) and \`${analyticsUrl(input)}\` (analytics; crashes, performance, player and logs use the same server).`;
}

function apiLogsSection(): string {
  return `## Task 4: Capture API requests

Only \`URLSession.shared\` is captured automatically. A session made with \`URLSession(configuration:)\`, also with \`.default\`, is **not**.
For every place from Task 0 that builds its own configuration, wrap the configuration **before** the session is created:

${fence("swift", customSessionCode)}

- Alamofire: \`Session(configuration: APIObservability.shared.configureURLSessionConfiguration(configuration))\`.
- Keep every other setting of the configuration and every request exactly as it was.
- Do not add any other headers or body keys to the masking list unless the human asks. The defaults already mask auth tokens, cookies and passwords.`;
}

function analyticsSection(): string {
  return `## Task 5: Analytics (every screen, login, payment, purchase and player event)

Already on after Task 3: \`app_open\`, sessions and UIKit screen views are tracked automatically.
Send custom events with \`APIAnalytics.shared.logEvent("name", parameters: [...])\`. Event and parameter names: letters, digits
and \`_\`, start with a letter, max 40 characters. Values: \`String\`, \`Int\`, \`Double\`, \`Bool\` only (convert \`Decimal\` with
\`NSDecimalNumber(decimal: value).doubleValue\`). Skip a parameter whose value is missing; never send placeholders.
Add the screen name where the user did the action as \`screen\` when it is easy to know.

### 5a. Screens
- **SwiftUI:** add \`.trackScreen("Screen Name")\` to the root view of **every** screen in your Task 0 inventory (tabs, pushed screens, sheets, full-screen covers). Use short human names like \`"Home"\`, \`"Product Detail"\`.
- **UIKit:** tracked automatically. Check that no screen in the inventory is left without a name.

### 5b. Login, signup and logout
| Event | When | Parameters |
|---|---|---|
| \`login_started\` | user taps login / starts a login method | \`method\` |
| \`login_success\` | login succeeded (right after \`setUser\`) | \`method\`, \`is_new_user\` if known |
| \`login_failed\` | login failed | \`method\`, \`error_code\`, \`error_reason\` (short, no personal data) |
| \`signup_started\` / \`signup_success\` / \`signup_failed\` | same for signup | same as login |
| \`otp_requested\` / \`otp_verified\` / \`otp_failed\` | only if the app uses OTP | \`method\` (never the OTP itself) |
| \`logout\` | user logs out, or the session expires | \`reason\`: \`user\`, \`expired\` or \`deleted\` |

\`method\` is the same word as \`loginType\` in Task 3.

### 5c. Payments and purchases
Log every step of every in-app purchase, subscription and other payment path from your inventory.

| Event | When |
|---|---|
| \`paywall_viewed\` | a paywall, plan list or store screen is shown (\`products_shown\`: product IDs joined with commas) |
| \`product_selected\` | the user picks a product or plan |
| \`purchase_started\` | the purchase sheet / payment flow is opened |
| \`purchase_success\` | purchase verified and finished (\`Transaction\` verified, or the gateway confirmed) |
| \`purchase_failed\` | error (\`error_code\`, \`error_reason\`) |
| \`purchase_cancelled\` | the user cancelled (\`userCancelled\`, gateway cancel) |
| \`purchase_pending\` | Ask to Buy or deferred / pending payment |
| \`restore_started\` / \`restore_success\` / \`restore_failed\` | restore purchases (\`restored_count\` on success) |
| \`subscription_renewed\` / \`subscription_changed\` / \`subscription_expired\` / \`subscription_refunded\` | seen in \`Transaction.updates\`, or the app's subscription status check |
| \`payment_started\` / \`payment_success\` / \`payment_failed\` / \`payment_cancelled\` | non-App-Store payments (Razorpay, Stripe, ...), with \`gateway\` and \`order_id\` |

Parameters (send all that the code can read; StoreKit 2 names in brackets):
- \`product_id\` (\`product.id\`), \`product_name\` (\`displayName\`), \`product_type\` (\`consumable\`, \`non_consumable\`, \`auto_renewable\`, \`non_renewing\`)
- \`price\` (\`product.price\` as Double), \`price_display\` (\`displayPrice\`), \`currency\` (\`priceFormatStyle.currencyCode\`)
- \`storefront\` App Store country (\`await Storefront.current?.countryCode\`, StoreKit 1: \`SKPaymentQueue.default().storefront?.countryCode\`), \`storefront_id\`
- \`subscription_period\` (e.g. \`1_month\`), \`subscription_group\`, \`is_trial\`, \`offer_type\` (\`introductory\`, \`promotional\`, \`code\`), \`offer_id\`
- \`quantity\`, \`transaction_id\`, \`original_transaction_id\`, \`environment\` (\`sandbox\` / \`production\`), \`payment_method_type\` (\`apple_pay\`, \`card\`, \`upi\`, \`wallet\`: the type only)
- \`error_code\`, \`error_reason\` on failures, \`screen\` where it started

Never send card numbers, CVV, expiry, bank details, receipts, signed JWS transactions, billing names or addresses.
Read \`Storefront.current\` inside the purchase's existing async code, never by blocking.

### 5d. Video player
The SDK tracks every \`AVPlayer\` automatically on the user's **Player Observer** page: start, first frame, play, pause, seek, buffering, stalls,
errors, end and exits. Do this as well:
1. **Name every playback:** after the app sets a player item, call \`APIAnalytics.shared.setPlayerContent(player, id: contentId, title: title)\`, and again after \`replaceCurrentItem(with:)\`.
2. **Manifest details:** add \`PlayerAnalytics.swift\` below to the app target, and call \`PlayerAnalytics.logManifestDetails(for: item, contentId: contentId)\` once for every new item. It sends \`player_manifest_loaded\` with the audio tracks, subtitles and video qualities from the HLS manifest.
3. **Changes and actions:** log these where the app's own code does them (button actions, menu selections, observers it already has):

| Event | Parameters |
|---|---|
| \`player_play\`, \`player_pause\`, \`player_resume\`, \`player_complete\`, \`player_exit\` | \`content_id\`, \`position_sec\` |
| \`player_seek\` | \`content_id\`, \`from_sec\`, \`to_sec\` |
| \`player_error\` | \`content_id\`, \`error_code\`, \`error_reason\` |
| \`player_audio_changed\` | \`content_id\`, \`from\`, \`to\` (track names) |
| \`player_subtitle_changed\` | \`content_id\`, \`from\`, \`to\` (\`off\` when turned off) |
| \`player_quality_changed\` | \`content_id\`, \`from\`, \`to\`, \`mode\` (\`manual\` from the app's menu, \`auto\` from adaptive streaming), \`bitrate_kbps\` |
| \`player_speed_changed\` | \`content_id\`, \`rate\` |
| \`player_pip_started\` / \`player_pip_stopped\`, \`player_airplay_started\` / \`player_airplay_stopped\`, \`player_fullscreen\` | \`content_id\` (only if the app has these) |

- If the system player UI picks audio or subtitles (\`AVPlayerViewController\`), observe \`AVPlayerItem.mediaSelectionDidChangeNotification\` and read \`item.currentMediaSelection.selectedMediaOption(in: group)\`.
- For \`auto\` quality changes, observe \`AVPlayerItem.newAccessLogEntryNotification\` and log only when \`accessLog()?.events.last?.indicatedBitrate\` really changes.
- Remove every observer you add when the player screen closes (\`removeObserver\`, or keep the token and release it). Keep only weak references to the player.
- \`position_sec\`: \`player.currentTime().seconds\`, skipped when it is not finite.

${fence("swift", playerAnalyticsCode)}

### 5e. Handled errors
Where the app already catches errors (network, parsing, purchase, player), also call \`APIAnalytics.shared.logError(error, context: "checkout")\`.

### 5f. Logs (Realtime and Saved logs)
- \`print\` and \`NSLog\` are captured automatically. Do not change them.
- \`Logger\` and \`os_log\` **cannot** be captured. If the app has one central logger class, add one line there that also calls \`APILog.debug\`, \`.info\`, \`.warning\` or \`.error\` with the same text and level. If \`Logger\` is used all over the app, do not rewrite it: say so in the report. A line that already goes to \`print\` must not also go to \`APILog\`, or it appears twice.
- API calls, events, screens, player states and crashes are added to the same list by the SDK. Do not log them again.
- At most 200 lines per second are kept. Never log inside a tight loop or per video frame.`;
}

function crashesSection(input: AiGuideInput): string {
  return `## Task 6: Crash reports with readable stacks (dSYM upload)

Crash reporting is already on after Task 3. These steps turn memory addresses into \`File.swift:42\`.

1. App target build settings: **Debug Information Format** (\`DEBUG_INFORMATION_FORMAT\`) = \`dwarf-with-dsym\` for **both Debug and Release**.
2. App target build settings: \`ENABLE_USER_SCRIPT_SANDBOXING = NO\` (the upload script reads the dSYM and writes a log in \`~/Library/Logs\`).
3. Add a **Run Script build phase** to the app target, named \`Upload dSYMs (APIObservability)\`, as the **last** phase, shell \`/bin/sh\`, with "Based on dependency analysis" **off** (\`alwaysOutOfDate = 1\`):

${fence("sh", aiRunScriptCode)}

4. Input Files of that phase (one per line):

${fence("text", `\${DWARF_DSYM_FOLDER_PATH}/\${DWARF_DSYM_FILE_NAME}/Contents/Resources/DWARF/\${TARGET_NAME}
$(BUILT_PRODUCTS_DIR)/$(INFOPLIST_PATH)
$(BUILT_PRODUCTS_DIR)/$(UNLOCALIZED_RESOURCES_FOLDER_PATH)/${INFO_PLIST_FILE_NAME}`)}

5. Add a test crash button to a screen the human can reach, **inside \`#if DEBUG\`**:

${fence("swift", crashTestCode)}

The upload runs in the background and is skipped for dSYMs already uploaded. On Archive the same script also reports the release (Task 9).
Manual fallback for CI: \`scripts/upload-dsyms.sh --url ${input.baseUrl} --api-key <key> --path <MyApp.xcarchive>\` from the SDK folder.`;
}

function performanceSection(): string {
  return `## Task 7: Performance monitoring

Nothing to add: \`autoTrackPerformance\` is on by default (memory, CPU, battery, hangs, leaks), and \`ObservabilitySetup\` turns
\`performanceProfiling\` on in Debug builds only. Never enable \`performanceProfiling\` in Release: it uses an undocumented malloc hook.`;
}

function sourceSection(input: AiGuideInput): string {
  const switchState = input.sourceUploadEnabled
    ? "**on** for this project, so uploads will be accepted."
    : "**off** for this project. Do the steps anyway, and tell the human in your report to turn on *Upload source code at archive* in the dashboard (project → Settings). Until then the server refuses uploads with 403, which is harmless.";
  return `## Task 8: Source code snippets and AI fix suggestions

With source uploaded, crash and performance pages show the code around the problem and the dashboard can suggest a fix.
Only \`.swift .m .mm .h .c .cpp\` files are sent; Pods, tests, plists, \`.env\` and files that look like secrets are skipped.
The "Upload source code at archive" switch is currently ${switchState}

1. Make sure the app's scheme is **shared** (\`<Project>.xcodeproj/xcshareddata/xcschemes/<Scheme>.xcscheme\`). If it only exists under \`xcuserdata\`, ask the human to tick *Manage Schemes → Shared*, or copy it there.
2. In that scheme's \`<ArchiveAction>\`, add a post-action. Copy the \`BuildableReference\` from the scheme's \`BuildAction\` (the app target), and keep the XML escaping:

${fence(
  "xml",
  `<PostActions>
   <ExecutionAction
      ActionType = "Xcode.IDEStandardExecutionActionsCore.ExecutionActionType.ShellScriptAction">
      <ActionContent
         title = "Upload source (APIObservability)"
         scriptText = "${escapeXmlAttribute(aiSourcePostActionCode)}">
         <EnvironmentBuildable>
            <!-- paste the app's BuildableReference from BuildAction here -->
         </EnvironmentBuildable>
      </ActionContent>
   </ExecutionAction>
</PostActions>`,
)}

3. Optional: a \`.obsignore\` file in the project folder lists more paths never to upload:

${fence("text", obsignoreExample)}`;
}

/** Escapes a shell script for an .xcscheme XML attribute, the way Xcode writes it. */
function escapeXmlAttribute(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "&#10;");
}

function releaseSection(): string {
  return `## Task 9: Release Monitor

Nothing to add. On every **Product → Archive** the Run Script from Task 6 reports the version, build number and last git commit
to the dashboard's Releases page. Log: \`~/Library/Logs/APIObservability/release.log\`.`;
}

/**
 * One analytics event sent with curl, to prove the key and server URL work.
 * The backend needs UUIDs for eventId, sessionId and anonymousId, so uuidgen makes them.
 */
export function testEventCurl(endpoint: string, apiKey: string): string {
  return `NOW=$(date -u +%Y-%m-%dT%H:%M:%SZ)
curl -sS -w "\\nHTTP %{http_code}\\n" -X POST "${endpoint}" \\
  -H "Content-Type: application/json" -H "x-api-key: ${apiKey}" \\
  -d '{"sentAt":"'$NOW'","events":[{"eventId":"'$(uuidgen)'","sessionId":"'$(uuidgen)'","anonymousId":"'$(uuidgen)'","name":"ai_setup_check","type":"custom","timestamp":"'$NOW'","properties":{"source":"ai_setup_guide"}}]}'`;
}

function verifySection(input: AiGuideInput): string {
  const keyForCurl = hasRealKey(input) ? input.apiKey : "<API key>";
  return `## Task 10: Verify (you run these)

1. Run the security check from rule 6 again on the final project.
2. Build for the simulator: \`xcodebuild -scheme <Scheme> -destination 'generic/platform=iOS Simulator' build\` (add \`-workspace\` or \`-project\`). It must succeed with no new warnings from your changes.
3. Check: \`${INFO_PLIST_FILE_NAME}\` is in the app target's resources and is **not** ignored: \`git check-ignore ${INFO_PLIST_FILE_NAME}\` prints nothing.
4. Check: the API key appears in no Swift, xcconfig or script file: \`git grep -n "<first 12 characters of the key>" -- '*.swift' '*.xcconfig' '*.sh'\` prints nothing.
5. Check the key and server with one test event. Expect \`HTTP 202\` and \`"inserted":1\` in the output:

${fence("sh", testEventCurl(analyticsUrl(input), keyForCurl))}

   401 means the key does not belong to this server. The free server may sleep: if the first call times out, wait 60 seconds and retry once.
6. After the build, \`~/Library/Logs/APIObservability/dsym-upload.log\` exists and shows an upload (or "already uploaded").
7. Coverage: compare your Task 0 inventory with your changes. Every screen has tracking, every login/signup/logout path calls \`setUser\` and logs its events, \`start(user:isEnabled:)\` gets the app's switch, every payment and purchase path logs every step, and every player logs its events. Fix any gap before the report.
8. Safety: search your added code for \`!\`, \`try!\`, \`fatalError\` and synchronous waits (outside the \`#if DEBUG\` crash button). There must be none.

## Task 11: Steps for the human (print these in your report)

1. Run the app on a simulator or device and make one API call. In the dashboard open the project, then the user (a guest is shown by device ID). The app's \`print\` lines and API calls appear under **Realtime logs** in about 3 seconds, the full request under **Logs** in about 10 seconds, and \`app_open\` under **Analytics** in up to 30 seconds (press Refresh).
2. Log in. The users list now has your user ID with the email, and new data lands there. Log out: new data lands under **Guest**.
3. Open the user's **Debug view** and switch **Debug** on. Do a few actions: the events appear within a second (the first one can take a few seconds), and are also counted in Analytics. Switch it off again.
4. Turn the SDK off (\`isEnabled: false\`) and run the app: nothing new appears for this user. Turn it on again.
5. Play a video: it appears under **Player Observer**, and \`player_manifest_loaded\` shows the audio, subtitle and quality lists. Change audio, subtitles and quality, and check those events.
6. Make a sandbox purchase (and cancel one): the \`purchase_*\` events show the product, price, currency and storefront.
7. Stop the Xcode debugger, open the app from the home screen, tap **Test crash**, then open the app again. The crash appears under **Crashes** with file and line.
8. Project → **Settings → Debug symbols** lists the build's dSYMs.
9. Product → **Archive**: the build appears on the **Releases** page.

## Final report (your last message)

- Files added and changed (one line each, with why).
- Results of every check in Task 10.
- What the human still has to do (Task 11, plus turning on source upload if it is off).
- The Task 0 inventory, and for each item what you added: the user-flow map (created / updated / saved / restored / cleared, each with file and function) and where \`setUser\` / \`start(user:isEnabled:)\` is called for each, every screen name, and every event with the file and function that sends it.
- Where the SDK switch comes from, how the app writes logs, and every existing log line that prints a secret.
- Anything you skipped, and why.`;
}

function troubleshootingSection(): string {
  return `## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| \`HTTP 401\` in the Xcode console | The key does not match the server in \`${INFO_PLIST_FILE_NAME}\`. Copy both from project Settings again. |
| Requests from one client are missing | That client builds its own URLSessionConfiguration: wrap it (Task 4). |
| Crash shows only addresses | No dSYM for that build: check Task 6 steps 1 to 4 and \`dsym-upload.log\`. |
| Run Script: "Sandbox: bash deny" | \`ENABLE_USER_SCRIPT_SANDBOXING\` is still \`YES\` for the app target. |
| Run Script: "run-dsym-upload not found" | The package is local or its folder name differs: point \`SDK_SCRIPT\` at \`<SDK folder>/scripts/run-dsym-upload\`. |
| Logs have no user id or email | \`ObservabilitySetup.setUser\` is not called after that login path, or the user model's fields are empty (Task 3). |
| Data lands under the old user after logout | \`setUser(nil)\` is missing on that path, or the next launch passes the old user to \`start\` (Task 3). |
| Events are in the Debug view but Analytics shows 0 | \`analytics.debug\` is \`true\`: remove it and use the dashboard's **Debug** switch. |
| Some log lines are missing | They are written with \`Logger\` or \`os_log\`, which cannot be captured: use \`APILog\` (Task 5f). |
| Nothing at all arrives | \`ObservabilitySetup.start(user:isEnabled:)\` is not called or gets \`false\`, or the plist is not in the app bundle (the console prints "plist missing"). |`;
}

/** Builds the full Markdown file. Same input always gives the same text. */
export function buildAiIntegrationGuide(input: AiGuideInput): string {
  const sections = [
    headerSection(input),
    rulesSection(),
    discoverSection(input),
    addSdkSection(),
    plistSection(input),
    startSection(input),
    apiLogsSection(),
    analyticsSection(),
    crashesSection(input),
    performanceSection(),
    sourceSection(input),
    releaseSection(),
    verifySection(input),
    troubleshootingSection(),
  ];
  return sections.join("\n\n") + "\n";
}
