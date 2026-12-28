/** The four tabs of the Docs page. */
export type GuideTab = "projects" | "logs" | "analytics" | "crashlytics" | "performance" | "source" | "releases" | "player" | "userlogs";

/**
 * Copy-paste code for the setup guide, filled with the project's own values.
 *
 * Kept as plain functions (no React) so the exact text is unit tested:
 * a wrong argument name here would break every app that copies it.
 * The code must match the SDK's public API (APIObservabilityKit).
 */

/** The values that make the code samples ready to paste for one project. */
export interface GuideValues {
  apiKey: string;
  /** Backend base URL without a trailing slash, e.g. https://api.example.com */
  baseUrl: string;
  projectName: string;
  bundleId: string;
}

/** Placeholder shown while the key loads or when the user cannot read it. */
export const API_KEY_PLACEHOLDER = "YOUR_PROJECT_API_KEY";

export function monitoringUrl(values: GuideValues): string {
  return `${values.baseUrl}/api/v1/monitoring/logs`;
}

export function analyticsUrl(values: GuideValues): string {
  return `${values.baseUrl}/api/v1/analytics/events`;
}

/** Swift package URL of the SDK: Xcode > File > Add Package Dependencies. */
export const SDK_REPOSITORY_URL = "https://github.com/techHunting-Pegasus/ApiobservailtyKitiOS";

/** Starts both parts of the SDK. Shared by the SwiftUI and the UIKit sample. */
function startObservabilityCode(values: GuideValues): string {
  return `/// Starts APIObservabilityKit. Call it on the main thread.
@MainActor
func startObservability() {
    // 1. API request logs, and who the user is
    APIObservability.shared.start(
        configuration: APIObservabilityConfiguration(
            monitoringURL: URL(string: "${monitoringUrl(values)}"),
            apikey: "${values.apiKey}",
            appUserId: nil,      // your logged-in user's ID, nil = guest
            appUserEmail: nil    // optional, shown in the users list
        )
    )

    // 2. Analytics, crashes, performance, player and logs (print)
    APIAnalytics.shared.start(
        configuration: APIAnalyticsConfiguration(
            apiKey: "${values.apiKey}",
            endpoint: URL(string: "${analyticsUrl(values)}")!
        )
    )
}`;
}

/** App start code (SwiftUI) with the ON/OFF switch. */
export function appStartCode(values: GuideValues): string {
  return `import SwiftUI
import APIObservabilityKit

@main
struct MyApp: App {
    /// true = the SDK runs. Replace it with your own check to run it only for some users.
    static let isSDKEnabled = true

    init() {
        if Self.isSDKEnabled { startObservability() }
    }

    var body: some Scene {
        WindowGroup { ContentView() }
    }
}

${startObservabilityCode(values)}`;
}

/** UIKit variant of the start code (AppDelegate). */
export function appDelegateStartCode(values: GuideValues): string {
  return `import UIKit
import APIObservabilityKit

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
    /// true = the SDK runs. Replace it with your own check to run it only for some users.
    static let isSDKEnabled = true

    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        if Self.isSDKEnabled { startObservability() }
        return true
    }
}

${startObservabilityCode(values)}`;
}

/** The two calls that keep the dashboard's users list correct. */
export const userIdentityCode = `// After login or signup succeeds: your own account ID, never an email or phone number
APIAnalytics.shared.setUserId("user_8841")

// After logout: the user is a guest again, shown by device ID
APIAnalytics.shared.setUserId(nil)`;

/** Full logs configuration with every useful option, in the init's required order. */
export function logsFullConfigCode(values: GuideValues): string {
  return `APIObservability.shared.start(
    configuration: APIObservabilityConfiguration(
        enabled: true,
        // What is printed in the Xcode console (debugging only)
        logRequestHeaders: true,
        logRequestBody: true,
        logResponseHeaders: true,
        logResponseBody: true,
        uploadLogs: true,
        maxBodySize: 1_000_000,      // bytes kept per body
        interval: 10,                // seconds between uploads
        batchSize: 20,               // logs per upload
        monitoringURL: URL(string: "${monitoringUrl(values)}"),
        apikey: "${values.apiKey}",
        ignoredHosts: ["analytics.google.com"],   // never captured
        sensitiveHeaders: APIObservabilityConfiguration.defaultSensitiveHeaders
            .union(["x-session-token"]),
        sensitiveBodyKeys: APIObservabilityConfiguration.defaultSensitiveBodyKeys
            .union(["otp", "pin"]),
        appUserId: "user-123",                   // your logged-in user's id (or nil)
        appUserEmail: "user@example.com",        // optional, shown on each log
        logintype: "email",                      // optional, e.g. guest / email / google
        deviceId: UIDevice.current.identifierForVendor?.uuidString,
        includedHosts: [],                       // empty = all hosts
        uploadRequestHeaders: true,
        uploadRequestBody: true,
        uploadResponseHeaders: true,
        uploadResponseBody: true,
        logToConsole: false                      // keep false in Release
    )
)`;
}

/** Custom URLSessions are not captured automatically; this wraps their configuration. */
export const customSessionCode = `let config = URLSessionConfiguration.default
config.timeoutIntervalForRequest = 30

// Wrap the configuration BEFORE creating the session
let session = URLSession(
    configuration: APIObservability.shared.configureURLSessionConfiguration(config)
)`;

/** Analytics configuration with every option. */
export function analyticsFullConfigCode(values: GuideValues): string {
  return `let configuration = APIAnalyticsConfiguration(
    apiKey: "${values.apiKey}",
    endpoint: URL(string: "${analyticsUrl(values)}")!,
    debug: false,                 // keep false: true = events are not counted in Analytics
    debugDeviceName: "QA iPhone", // name in the Debug view
    flushInterval: 30,            // seconds between uploads
    batchSize: 20,                // events per upload
    autoTrackScreens: true,       // UIKit screens are tracked automatically
    sessionTimeout: 30 * 60,      // new session after 30 min in background
    autoTrackCrashes: true,       // crash reports (see the Crashes tab)
    logUploads: false,            // console output; keep false in Release
    autoTrackPerformance: true,   // memory, CPU, battery, hangs, leaks (Performance tab)
    performanceProfiling: false,  // Debug / TestFlight only (Performance tab)
    autoTrackPlayers: true,       // every AVPlayer (Player Observer tab)
    captureLogs: true             // print, NSLog, APILog (User logs tab)
)
APIAnalytics.shared.start(configuration: configuration)`;
}

export const logEventCode = `// Custom event: letters, digits and _ only, max 40 characters
APIAnalytics.shared.logEvent("add_to_cart", parameters: [
    "product_id": "SKU-123",
    "price": 9.99,
    "quantity": 2,
    "is_sale": true
])

// Handled error (shows as app_error)
do {
    try checkout()
} catch {
    APIAnalytics.shared.logError(error, context: "checkout")
}`;

export const swiftUIScreenCode = `struct HomeView: View {
    var body: some View {
        List { /* ... */ }
            .trackScreen("Home")   // logs screen_view each time it appears
    }
}`;

export const uikitScreenCode = `// UIKit screens are tracked automatically.
// Optional: give a screen a clearer name, or return nil to skip it.
class ProductViewController: UIViewController, AnalyticsScreenNaming {
    var analyticsScreenName: String? { "Product Detail" }
}

// Or log a screen yourself:
APIAnalytics.shared.logScreen("Checkout", screenClass: "CheckoutViewController")`;

export const flushCode = `// Upload pending events now (e.g. before logout)
APIAnalytics.shared.flush()`;

/** File name the dSYM upload script looks for; also the download name in Settings. */
/** The two optional performance flags (both have defaults, so this is only needed to change them). */
export function performanceConfigCode(values: GuideValues): string {
  return `var configuration = APIAnalyticsConfiguration(
    apiKey: "${values.apiKey}",
    autoTrackPerformance: true,   // default true; set false to turn performance monitoring off
    performanceProfiling: false   // default false; see below
)
#if DEBUG
// Exact allocating file:line for memory hotspots. Debug / TestFlight only,
// never in App Store builds (it uses an undocumented malloc hook).
configuration.performanceProfiling = true
#endif
APIAnalytics.shared.start(configuration: configuration)`;
}

/** Player Observer: the two optional lines (every AVPlayer is tracked without them). */
export function playerObserverCode(values: GuideValues): string {
  return `// On by default with analytics. Set autoTrackPlayers: false to turn it off.
APIAnalytics.shared.start(configuration: APIAnalyticsConfiguration(apiKey: "${values.apiKey}"))

// Optional 1: when the user logs in (nil on logout = guest, shown by device ID)
APIAnalytics.shared.setUserId("user_8841")

// Optional 2: a readable name for a playback (else the URL is shown)
let player = AVPlayer(url: videoURL)
APIAnalytics.shared.setPlayerContent(player, id: "movie_123", title: "Big Buck Bunny")`;
}

/** Start and stop of the whole SDK, for apps that decide per user whether it runs. */
export const sdkSwitchCode = `/// Call it with your own check: your server, remote config or a silent push.
@MainActor
func setObservability(enabled: Bool) {
    if enabled {
        startObservability()                 // from the Projects tab, step 5
    } else {
        APIAnalytics.shared.stop()           // events, crashes, performance, player, logs
        APIObservability.shared.stop()       // API request logs
    }
}`;

export const userLogsCode = `// Who the user is (nil on logout = guest, shown by device ID)
APIAnalytics.shared.setUserId("user_8841")

// Captured without any code: print and NSLog
print("Cart opened")

// Optional: a log line with a level (os_log and Logger cannot be captured)
APILog.info("Payment sheet opened")
APILog.error("Payment failed: \\(reason)")`;

export const INFO_PLIST_FILE_NAME = "APIObservability-Info.plist";

/** Escapes text for an XML element, so an odd character in a value cannot break the plist. */
function escapeXml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** APIObservability-Info.plist read by the dSYM upload script. */
export function infoPlist(values: Pick<GuideValues, "apiKey" | "baseUrl">): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>API_KEY</key>
	<string>${escapeXml(values.apiKey)}</string>
	<key>BASE_URL</key>
	<string>${escapeXml(values.baseUrl)}</string>
</dict>
</plist>`;
}

/** Run Script line when the SDK is a folder next to the app, not a Swift package. */
export const runScriptLine = `"\${SRCROOT}/path/to/ApiobservailtyKitiOS/scripts/run-dsym-upload"`;

export const runScriptInputFiles = `\${DWARF_DSYM_FOLDER_PATH}/\${DWARF_DSYM_FILE_NAME}/Contents/Resources/DWARF/\${TARGET_NAME}
$(BUILT_PRODUCTS_DIR)/$(INFOPLIST_PATH)
$(BUILT_PRODUCTS_DIR)/$(UNLOCALIZED_RESOURCES_FOLDER_PATH)/APIObservability-Info.plist`;

/** Manual dSYM upload (fallback when the build phase cannot be used, e.g. CI). */
export function manualUploadCode(values: GuideValues): string {
  return `path/to/ApiobservailtyKitiOS/scripts/upload-dsyms.sh \\
  --url ${values.baseUrl} \\
  --api-key ${values.apiKey} \\
  --path ~/Library/Developer/Xcode/Archives/<date>/MyApp.xcarchive`;
}

/** Archive post-action: uploads the source next to the dSYMs (reads the plist itself). */
export const sourcePostActionCode = `mkdir -p "$HOME/Library/Logs/APIObservability"
"\${SRCROOT}/path/to/ApiobservailtyKitiOS/scripts/upload-source.sh" > "$HOME/Library/Logs/APIObservability/source-upload.log" 2>&1`;

/** Manual source upload of one archive, with the project's URL and key. */
export function sourceUploadCode(values: GuideValues): string {
  return `path/to/ApiobservailtyKitiOS/scripts/upload-source.sh \\
  --url ${values.baseUrl} \\
  --api-key ${values.apiKey} \\
  --archive ~/Library/Developer/Xcode/Archives/<date>/MyApp.xcarchive \\
  --src /path/to/MyApp`;
}

/** Example .obsignore: one glob per line, relative to SRCROOT. */
export const obsignoreExample = `# Never upload these (one pattern per line)
Generated/
Secrets/*
*Keys.swift`;

export const buildXcframeworkCode = `cd path/to/ApiobservailtyKitiOS
bash scripts/build-xcframework.sh
# Output: build/APIObservabilityKit.xcframework`;

export const crashTestCode = `#if DEBUG
Button("Test crash") {
    let value: Int? = nil
    print(value!)   // crashes on purpose; open the app again to send the report
}
#endif`;

/** Reports an archive to the Release Monitor by hand (CI, or an archive made before setup). */
export function releaseReportCode(values: GuideValues): string {
  return `path/to/ApiobservailtyKitiOS/scripts/report-release.sh \\
  --url ${values.baseUrl} \\
  --api-key ${values.apiKey} \\
  --archive ~/Library/Developer/Xcode/Archives/<date>/MyApp.xcarchive \\
  --src /path/to/MyApp`;
}
