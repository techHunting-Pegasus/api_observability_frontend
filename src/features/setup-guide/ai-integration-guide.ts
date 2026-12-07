import {
  API_KEY_PLACEHOLDER,
  analyticsUrl,
  crashTestCode,
  customSessionCode,
  gitignoreLine,
  INFO_PLIST_FILE_NAME,
  infoPlist,
  monitoringUrl,
  obsignoreExample,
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
export const AI_GUIDE_VERSION = 1;

export const AI_GUIDE_FILE_NAME = "APIObservability-AI-Setup.md";

/** Public Git URL of the SDK. Also the folder name Xcode uses under SourcePackages/checkouts. */
export const SDK_REPOSITORY_URL = "https://github.com/techHunting-Pegasus/ApiobservailtyKitiOS";

/** The one line a developer pastes into their agent together with the file. */
export const AI_GUIDE_PROMPT = `Read ${AI_GUIDE_FILE_NAME} completely, then implement every task in it in this iOS project and finish with the report it asks for.`;

/** Everything the guide needs: the project's values plus the current Settings switches. */
export interface AiGuideInput extends GuideValues {
  /** "Upload source code at archive" switch in project Settings. */
  sourceUploadEnabled: boolean;
  /** Shown in the header so an old file is easy to spot. */
  generatedAt: Date;
}

/** Keeps user-typed text (project name, bundle ID) on one line and out of code spans. */
function oneLine(text: string): string {
  return text.replace(/[\r\n]+/g, " ").replace(/`/g, "'").trim();
}

function hasRealKey(input: AiGuideInput): boolean {
  return input.apiKey !== API_KEY_PLACEHOLDER && input.apiKey.trim() !== "";
}

function fence(language: string, code: string): string {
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
 * Swift file the agent adds to the app. The key is read from the git-ignored
 * plist at runtime, so it is never hard-coded in source control.
 */
export const observabilitySetupCode = `import Foundation
import APIObservabilityKit

/// Starts APIObservabilityKit: API request logs, analytics, crash reports and performance.
/// The API key and server URL come from APIObservability-Info.plist (git-ignored),
/// so the key is never written in Swift code.
enum ObservabilitySetup {
    /// Call once, as early as possible during app launch, on the main thread
    /// (App.init and AppDelegate already are). APIAnalytics.start is main-actor isolated.
    @MainActor
    static func start() {
        guard let config = readConfig() else {
            // A missing or incomplete plist must never crash the app: monitoring is skipped.
            print("APIObservability: APIObservability-Info.plist missing or incomplete, SDK not started")
            return
        }

        #if DEBUG
        let isDebugBuild = true
        #else
        let isDebugBuild = false
        #endif

        APIObservability.shared.start(
            configuration: APIObservabilityConfiguration(
                monitoringURL: config.baseURL.appendingPathComponent("api/v1/monitoring/logs"),
                apikey: config.apiKey,
                logToConsole: isDebugBuild
            )
        )

        var analytics = APIAnalyticsConfiguration(
            apiKey: config.apiKey,
            endpoint: config.baseURL.appendingPathComponent("api/v1/analytics/events"),
            logUploads: isDebugBuild
        )
        analytics.debug = isDebugBuild                 // Debug builds show up live in the dashboard's Debug view
        analytics.performanceProfiling = isDebugBuild  // never in App Store builds
        APIAnalytics.shared.start(configuration: analytics)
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

function headerSection(input: AiGuideInput): string {
  const keyLine = hasRealKey(input)
    ? "filled in below (keep it out of git, see the rules)"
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

What the app gets: every API request logged (with sensitive headers masked), Firebase-style analytics, crash reports with
file:line, performance monitoring (memory, CPU, hangs, leaks), source snippets and AI fix suggestions on issues, and every
Archive listed in the Release Monitor.`;
}

function rulesSection(): string {
  return `## Rules for the agent (follow all of them)

1. **Additive changes only.** Never delete, rename or rewrite existing code, targets, schemes, build phases or build settings except the ones this file names.
2. Do **not** change signing, team, bundle ID, version numbers or the deployment target. If the app target's iOS deployment target is **below 17.6**, stop and ask the human.
3. The API key goes **only** in \`${INFO_PLIST_FILE_NAME}\`, and that file goes in \`.gitignore\`. Never write the key in Swift, xcconfig, scripts or commit messages. This guide file may hold the key too: if it is inside the repository, add \`${AI_GUIDE_FILE_NAME}\` to \`.gitignore\` as well.
4. Keep the SDK's default masking of sensitive headers and body keys (authorization, cookie, password, token, ...). Never turn it off.
5. Test-only code (the test crash button) must be inside \`#if DEBUG\`.
6. Only add the build scripts this file gives you. **Security check:** before your first build, look at every Run Script phase and Build Rule of the app target. If one downloads and runs remote code (for example \`curl ... | sh\`, or \`sh -c "\${SOME_VARIABLE}"\` with a long encoded build setting), **do not build**. Stop and warn the human.
7. Ask the human only for what Task 0 says may be missing. Everything else is in this file.
8. If a build fails twice with the same error, stop and report the error instead of trying random changes.
9. If the project is generated by **Tuist** or **XcodeGen**, make every project change in its manifest (\`Project.swift\` / \`project.yml\`), not in \`project.pbxproj\`.
10. Before editing \`project.pbxproj\`, copy it to \`project.pbxproj.backup\`. After each edit run \`plutil -lint\` on it and \`xcodebuild -list\` on the project. Delete the backup at the end if both pass.`;
}

function discoverSection(input: AiGuideInput): string {
  const keyTask = hasRealKey(input)
    ? ""
    : `\n- **API key:** this file has no key. Ask the human for the project API key (dashboard → project → Settings → View API key), or for the \`${INFO_PLIST_FILE_NAME}\` file they downloaded there.`;
  return `## Task 0: Look at the project first (no changes yet)

Find and write down:
- The \`.xcworkspace\` (if any) and \`.xcodeproj\`, and the **app target** whose bundle ID is \`${oneLine(input.bundleId)}\`.
- The app entry point: a SwiftUI \`@main\` struct conforming to \`App\`, or a UIKit \`AppDelegate\`. An Objective-C AppDelegate is fine too (see Task 3).
- How dependencies are managed: Swift Package Manager, CocoaPods, Carthage, Tuist or XcodeGen.
- Every place that creates its own \`URLSessionConfiguration\` / \`URLSession(configuration:)\`, and any Alamofire \`Session(configuration:)\` or Moya provider.
- Other crash reporters (Firebase Crashlytics, Sentry). They can stay; the SDK works next to them.
- \`git status\`. If there are uncommitted changes, tell the human before you start, so your changes are easy to review.${keyTask}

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
2. Add it to \`.gitignore\` (create the file if needed):

${fence("gitignore", gitignoreLine)}

3. If it is already tracked by git, run \`git rm --cached\` on it so the key leaves the index but the file stays on disk.

Both the app (Task 3) and the build scripts (Tasks 6 and 8) read the key and server URL from this file.`;
}

function startSection(input: AiGuideInput): string {
  return `## Task 3: Start the SDK when the app launches

Add a new Swift file \`ObservabilitySetup.swift\` to the app target:

${fence("swift", observabilitySetupCode)}

Call \`ObservabilitySetup.start()\` **once**, as early as possible:
- **SwiftUI:** in the \`init()\` of the \`@main\` App struct (add an \`init()\` if there is none; keep everything already in it).
- **UIKit:** first line of \`application(_:didFinishLaunchingWithOptions:)\` in the AppDelegate.
- **Objective-C AppDelegate:** add \`@objc final class ObservabilityBridge: NSObject { @MainActor @objc static func start() { ObservabilitySetup.start() } }\` to the Swift file, then call \`[ObservabilityBridge start];\` (import the generated \`<Module>-Swift.h\`).

Call it before any networking code creates a URLSession. It must not run more than once.

The endpoints used are \`${monitoringUrl(input)}\` (API logs) and \`${analyticsUrl(input)}\` (analytics, crashes, performance).`;
}

function apiLogsSection(): string {
  return `## Task 4: Capture API requests

\`URLSession.shared\` and sessions using \`URLSessionConfiguration.default\` created **after** the start call are captured automatically.
For every place from Task 0 that builds its own configuration, wrap the configuration **before** the session is created:

${fence("swift", customSessionCode)}

- Alamofire: \`Session(configuration: APIObservability.shared.configureURLSessionConfiguration(configuration))\`.
- Keep every other setting of the configuration and every request exactly as it was.
- Do not add any other headers or body keys to the masking list unless the human asks. The defaults already mask auth tokens, cookies and passwords.`;
}

function analyticsSection(): string {
  return `## Task 5: Analytics

Already on after Task 3: \`app_open\`, sessions and UIKit screen views are tracked automatically.

- **SwiftUI screens:** add \`.trackScreen("Screen Name")\` to the root view of each main screen (tab roots, navigation destinations). Use short human names like \`"Home"\`, \`"Product Detail"\`.
- **Custom events:** do **not** invent events. Instead, at the end, list 3–5 suggested events (name + parameters) for the human, e.g. \`APIAnalytics.shared.logEvent("add_to_cart", parameters: ["product_id": id])\`. Event names: letters, digits and \`_\`, max 40 characters.
- **Handled errors** (optional, only where errors are already caught): \`APIAnalytics.shared.logError(error, context: "checkout")\`.`;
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
3. Check: \`${INFO_PLIST_FILE_NAME}\` is in the app target's resources, is listed in \`.gitignore\`, and \`git status\` does not show it as a new file to commit.
4. Check: the API key does not appear in any tracked file: \`git grep -n "<first 12 characters of the key>"\` prints nothing.
5. Check the key and server with one test event. Expect \`HTTP 202\` and \`"inserted":1\` in the output:

${fence("sh", testEventCurl(analyticsUrl(input), keyForCurl))}

   401 means the key does not belong to this server. The free server may sleep: if the first call times out, wait 60 seconds and retry once.
6. After the build, \`~/Library/Logs/APIObservability/dsym-upload.log\` exists and shows an upload (or "already uploaded").

## Task 11: Steps for the human (print these in your report)

1. Run the app on a simulator or device and make one API call. Within ~10 seconds it appears under **Logs**, and \`app_open\` under **Analytics → Debug view**.
2. Stop the Xcode debugger, open the app from the home screen, tap **Test crash**, then open the app again. The crash appears under **Crashes** with file and line.
3. Project → **Settings → Debug symbols** lists the build's dSYMs.
4. Product → **Archive**: the build appears on the **Releases** page.

## Final report (your last message)

- Files added and changed (one line each, with why).
- Results of every check in Task 10.
- What the human still has to do (Task 11, plus turning on source upload if it is off).
- Suggested custom analytics events (Task 5).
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
| Nothing at all arrives | \`ObservabilitySetup.start()\` is not called, or the plist is not in the app bundle (the console prints "plist missing"). |`;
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
