import { appDelegateStartCode, appStartCode, buildXcframeworkCode, type GuideValues } from "./guide-snippets";
import { Callout, CodeBlock, GuideStep, Mono } from "./guide-blocks";

/** Steps every app needs once, whatever features it uses: project, key, SDK, start code. */
export function ProjectsGuide({ values }: { values: GuideValues }) {
  return (
    <ol className="space-y-6">
      <GuideStep number={1} title="Create a project for your app">
        <p>
          On the <b>Projects</b> page click <b>Create Project</b>, enter the app name and its <b>Bundle ID</b> (must match
          the bundle identifier of your iOS app). One project = one app. Logs, analytics and crashes of that app all
          land in this project.
        </p>
      </GuideStep>

      <GuideStep number={2} title="Check the requirements">
        <p>
          iOS 17.6 or newer, Xcode 16 or newer, Swift. The SDK has no third-party dependencies. Bundle ID of this
          project: <Mono>{values.bundleId}</Mono>.
        </p>
      </GuideStep>

      <GuideStep number={3} title="Add the SDK to your app">
        <p>Build the framework once from the SDK folder:</p>
        <CodeBlock label="Terminal" code={buildXcframeworkCode} />
        <p>
          In Xcode: drag <Mono>APIObservabilityKit.xcframework</Mono> into your project → select your app target →{" "}
          <b>General</b> → <b>Frameworks, Libraries, and Embedded Content</b> → set it to <b>Embed & Sign</b>.
        </p>
        <Callout>
          Alternative (if the SDK source is next to your app): drag <Mono>APIObservabilityKit.xcodeproj</Mono> into your
          project and add <Mono>APIObservabilityKit.framework</Mono> under Embedded Content.
        </Callout>
      </GuideStep>

      <GuideStep number={4} title="Your project's API key and server">
        <p>These values are already filled into every code sample on this page:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            API key: <Mono>{values.apiKey}</Mono> (project Settings → API key → View)
          </li>
          <li>
            Server: <Mono>{values.baseUrl}</Mono>
          </li>
          <li>
            <b>APIObservability-Info.plist</b> with both values: project Settings → <b>Download APIObservability-Info.plist</b>{" "}
            (used for readable crashes, see the Crashlytics tab).
          </li>
        </ul>
        <Callout>
          Using an AI coding agent (Claude Code, Codex, Cursor)? In project Settings click <b>Download
          APIObservability-AI-Setup.md</b> and give it to the agent: it does every step on this page for you.
        </Callout>
        <Callout tone="warning">
          The key can only <b>send</b> data; it cannot read anything, so it is safe inside the app. Do not commit it to a
          public repository.
        </Callout>
      </GuideStep>

      <GuideStep number={5} title="Start the SDK when the app launches">
        <p>
          SwiftUI: put this in your <Mono>@main</Mono> App struct. It turns on API logs, analytics and crash reports with
          safe defaults.
        </p>
        <CodeBlock label="MyApp.swift" code={appStartCode(values)} />
        <p>UIKit: put the same calls in your AppDelegate.</p>
        <CodeBlock label="AppDelegate.swift" code={appDelegateStartCode(values)} />
      </GuideStep>

      <GuideStep number={6} title="Run the app and check this dashboard">
        <p>
          Run the app and make one API call. Within ~10 seconds the request appears under <b>Logs</b>, and{" "}
          <Mono>app_open</Mono> appears under <b>Analytics</b>. Then follow the <b>Logs</b>, <b>Analytics</b> and{" "}
          <b>Crashlytics</b> tabs above for the options of each feature.
        </p>
        <Callout>
          Nothing arrives? Look for <Mono>HTTP 401</Mono> in the Xcode console: the API key does not belong to the server
          you are sending to.
        </Callout>
      </GuideStep>
    </ol>
  );
}
