import {
  crashTestCode,
  infoPlist,
  manualUploadCode,
  runScriptInputFiles,
  runScriptLine,
  type GuideValues,
} from "./guide-snippets";
import { aiRunScriptCode } from "./ai-integration-guide";
import { Callout, CodeBlock, GuideStep, Mono } from "./guide-blocks";

/** Crash reporting and the full dSYM setup, Crashlytics-style. */
export function CrashesGuide({ values, projectId }: { values: GuideValues; projectId: string | null }) {
  return (
    <ol className="space-y-6">
      <GuideStep number={1} title="Crash reporting is already on">
        <p>
          Started by <Mono>APIAnalytics.shared.start</Mono> (Projects tab, step 5), because{" "}
          <Mono>autoTrackCrashes</Mono> is <Mono>true</Mono> by default. When the app crashes, the report is saved on the
          phone and sent the <b>next time the app opens</b>. It works next to Crashlytics or Sentry.
        </p>
        <Callout>
          Without the steps below a crash still appears under <b>Crashes</b>, but only as memory addresses like{" "}
          <Mono>MyApp + 0x1a2b</Mono>. The dSYM file of each build turns them into{" "}
          <Mono>CartView.checkout() — CartView.swift:42</Mono>.
        </Callout>
      </GuideStep>

      <GuideStep number={2} title="Add APIObservability-Info.plist to your app">
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Open{" "}
            {projectId ? (
              <a href={`/projects/${projectId}/settings`} className="font-medium text-brand hover:underline">
                your project → Settings
              </a>
            ) : (
              <b>your project → Settings</b>
            )}{" "}
            and click <b>Download APIObservability-Info.plist</b>. It already contains this project's API key and the
            server URL.
          </li>
          <li>
            Drag the file into your Xcode project (next to <Mono>Info.plist</Mono>). In the dialog tick{" "}
            <b>Copy items if needed</b> and your <b>app target</b>, then click <b>Finish</b>.
          </li>
          <li>
            Check: select the file → File inspector → <b>Target Membership</b> shows your app target ticked.
          </li>
        </ol>
        <p>Or create it by hand with this content (already filled for this project):</p>
        <CodeBlock label="APIObservability-Info.plist" code={infoPlist(values)} />
        <Callout tone="warning">
          It holds your API key. Commit it only to a <b>private</b> repository. If your app&apos;s repository is public,
          add the file to <Mono>.gitignore</Mono>.
        </Callout>
      </GuideStep>

      <GuideStep number={3} title="Add the Run Script build phase (automatic dSYM upload)">
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Select your project in the navigator → your <b>app target</b> → <b>Build Phases</b>.
          </li>
          <li>
            Click <b>+</b> → <b>New Run Script Phase</b>. Drag it to the <b>bottom</b> (after “Embed
            Frameworks”). Rename it <Mono>Upload dSYMs (APIObservability)</Mono>.
          </li>
          <li>Shell: <Mono>/bin/sh</Mono>. Paste this if you added the SDK as a Swift package:</li>
        </ol>
        <CodeBlock label="Run Script (Swift package)" code={aiRunScriptCode} />
        <p>
          Or this if you use the SDK folder or framework. Change <Mono>path/to</Mono> to where the SDK folder is, relative
          to your project:
        </p>
        <CodeBlock label="Run Script (SDK folder)" code={runScriptLine} />
        <p>
          4. Under <b>Input Files</b>, click <b>+</b> three times and add (needed because Xcode’s script sandbox only
          lets scripts read listed files):
        </p>
        <CodeBlock label="Input Files" code={runScriptInputFiles} />
        <p>
          5. Untick <b>Based on dependency analysis</b> so it runs on every build.
        </p>
        <Callout>
          The upload runs in the background: it never slows down or fails your build, and each dSYM is uploaded only
          once. Log file: <Mono>~/Library/Logs/APIObservability/dsym-upload.log</Mono>.
        </Callout>
      </GuideStep>

      <GuideStep number={4} title="Turn on dSYM files in Build Settings">
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            App target → <b>Build Settings</b> → search <Mono>Debug Information Format</Mono>.
          </li>
          <li>
            <b>Release</b>: <Mono>DWARF with dSYM File</Mono> (this is the default; just check it).
          </li>
          <li>
            <b>Debug</b>: also set <Mono>DWARF with dSYM File</Mono> if you want readable crashes from Xcode/simulator runs.
            Otherwise the script prints a note and skips Debug builds.
          </li>
          <li>Do the same for any of your own framework targets embedded in the app.</li>
        </ol>
      </GuideStep>

      <GuideStep number={5} title="Check the upload">
        <p>
          Build the app (or <b>Product → Archive</b> for App Store builds). In the Xcode build log you will see{" "}
          <Mono>APIObservability: uploading dSYMs … in the background</Mono>. After a few seconds the build’s dSYMs
          are listed in{" "}
          {projectId ? (
            <a href={`/projects/${projectId}/settings`} className="font-medium text-brand hover:underline">
              Settings → Debug symbols
            </a>
          ) : (
            <b>your project → Settings → Debug symbols</b>
          )}
          .
        </p>
      </GuideStep>

      <GuideStep number={6} title="Test with a crash">
        <p>Add a test button (DEBUG only), run the app <b>without</b> the Xcode debugger attached (stop it, then open the app from the home screen), tap it, then open the app again:</p>
        <CodeBlock label="Swift" code={crashTestCode} />
        <p>
          The crash appears under <b>Crashes</b> with function names and line numbers. If its dSYM was missing, it shows
          a yellow note with the missing UUID and becomes readable by itself once that dSYM is uploaded.
        </p>
      </GuideStep>

      <GuideStep number={7} title="Manual upload (fallback for CI or old builds)">
        <CodeBlock label="Terminal" code={manualUploadCode(values)} />
        <p>
          dSYMs of an archive are in Xcode → <b>Organizer</b> → right-click the archive → <b>Show in Finder</b> → Show
          Package Contents → <Mono>dSYMs</Mono>.
        </p>
      </GuideStep>
    </ol>
  );
}
