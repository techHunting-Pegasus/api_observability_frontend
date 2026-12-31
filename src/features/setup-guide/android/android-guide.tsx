import Link from "next/link";
import type { ReactNode } from "react";
import { Callout, CodeBlock, GuideStep, Mono } from "../guide-blocks";
import type { GuideTab, GuideValues } from "../guide-snippets";
import { ANDROID_AI_GUIDE_FILE_NAME } from "./android-ai-guide";
import * as code from "./android-snippets";

/** What a section is filled with. */
interface SectionProps {
  /** `bundleId` holds the package name here. */
  values: GuideValues;
  projectId: string | null;
}

/** One section per Docs tab, the same tabs as for iOS. */
const SECTIONS: Record<GuideTab, (props: SectionProps) => ReactNode> = {
  projects: StartSection,
  logs: LogsSection,
  analytics: AnalyticsSection,
  crashlytics: CrashesSection,
  performance: PerformanceSection,
  source: SourceSection,
  releases: ReleasesSection,
  player: PlayerSection,
  userlogs: UserLogsSection,
};

/** The Android half of the Docs page. */
export function AndroidGuide({ tab, ...props }: SectionProps & { tab: GuideTab }) {
  const Section = SECTIONS[tab];
  return (
    <ol className="space-y-6">
      <Section {...props} />
    </ol>
  );
}

/** A link into the project, or plain text when Docs was opened without one. */
function ProjectLink({ projectId, page, children }: { projectId: string | null; page: string; children: ReactNode }) {
  if (!projectId) return <b>{children}</b>;
  return (
    <Link href={`/projects/${projectId}${page}`} className="font-medium text-brand hover:underline">
      {children}
    </Link>
  );
}

function StartSection({ values, projectId }: SectionProps) {
  return (
    <>
      <GuideStep number={1} title="Add Android to your project">
        <p>
          Open the project → <ProjectLink projectId={projectId} page="/settings">Settings</ProjectLink> → <b>Apps</b> →{" "}
          <b>Add platform</b> → <b>Android</b>, and enter the package name (<Mono>applicationId</Mono> in{" "}
          <Mono>app/build.gradle</Mono>). Android gets its own API key, so its users and data stay apart from iOS.
          Package name of this project: <Mono>{values.bundleId}</Mono>.
        </p>
        <Callout>
          Using an AI coding agent (Claude Code, Codex, Cursor)? In the project Settings click{" "}
          <b>Download {ANDROID_AI_GUIDE_FILE_NAME}</b>, give it to the agent with the prompt shown there, and it does
          every step on this page for you.
        </Callout>
      </GuideStep>
      <GuideStep number={2} title="Check the requirements">
        <p>
          Android 7 or newer (<Mono>minSdk 24</Mono>), Kotlin or Java. API logs need OkHttp 4 or newer (Retrofit uses
          it), the player needs Media3 ExoPlayer. The SDK adds no other library to your app.
        </p>
      </GuideStep>
      <GuideStep number={3} title="Add the SDK">
        <p>
          From the Android SDK folder copy <Mono>{code.ANDROID_SDK_FILE_NAME}</Mono> to <Mono>app/libs/</Mono> and{" "}
          <Mono>{code.ANDROID_GRADLE_SCRIPT_NAME}</Mono> to <Mono>app/</Mono>. Then:
        </p>
        <CodeBlock label="app/build.gradle.kts" code={code.androidGradleCode} />
        <CodeBlock label="app/build.gradle (Groovy)" code={code.androidGroovyGradleCode} />
      </GuideStep>
      <GuideStep number={4} title={`Add ${code.ANDROID_CONFIG_FILE_NAME}`}>
        <p>
          Download it in <ProjectLink projectId={projectId} page="/settings">Settings → Apps → Android</ProjectLink> and
          put it in <Mono>app/src/main/assets/</Mono>. It holds the API key and the server:
        </p>
        <CodeBlock label={`app/src/main/assets/${code.ANDROID_CONFIG_FILE_NAME}`} code={code.androidConfig(values)} />
        <Callout tone="warning">
          The key can only <b>send</b> data, it cannot read anything. Do not commit it to a public repository.
        </Callout>
      </GuideStep>
      <GuideStep number={5} title="Start the SDK when the app launches">
        <p>One line turns on analytics, logs, crash reports and performance:</p>
        <CodeBlock label="MyApp.kt" code={code.androidStartCode} />
        <p>New Application class? Name it in the manifest:</p>
        <CodeBlock label="AndroidManifest.xml" code={code.androidManifestCode} />
      </GuideStep>
      <GuideStep number={6} title="Add the interceptor to your OkHttp client">
        <CodeBlock label="Kotlin" code={code.androidInterceptorCode} />
      </GuideStep>
      <GuideStep number={7} title="Tell the SDK who the user is">
        <p>The dashboard groups everything by user, so call this at every login and logout:</p>
        <CodeBlock label="Kotlin" code={code.androidUserCode} />
        <p>The user is remembered across app starts. Someone with the same ID on iOS is a separate user in the list.</p>
      </GuideStep>
      <GuideStep number={8} title="Run the app and check this dashboard">
        <p>
          Run the app, make one API call, then open the <ProjectLink projectId={projectId} page="">project</ProjectLink>,
          choose <b>Android</b> and click the user (or <b>Guest</b>). Realtime logs arrive after about 3 seconds, API
          logs after 10 and analytics after up to 30. A crash arrives when the app is opened again.
        </p>
        <Callout>
          Nothing arrives? Set <Mono>logToConsole = true</Mono> and filter Logcat by <Mono>APIObservability</Mono>.{" "}
          <Mono>HTTP 401</Mono> means that the key does not belong to the server you are sending to.
        </Callout>
      </GuideStep>
    </>
  );
}

function LogsSection() {
  return (
    <>
      <GuideStep number={1} title="Add the interceptor to every OkHttp client">
        <p>
          It logs URL, method, status, time, headers and bodies. Put it last, so it sees the headers your other
          interceptors add. Retrofit, Apollo, Coil and Ktor (OkHttp engine) work the same way.
        </p>
        <CodeBlock label="NetworkModule.kt" code={code.androidInterceptorCode} />
        <Callout>
          Not captured: WebView, <Mono>HttpURLConnection</Mono>, Cronet and other clients that do not use OkHttp.
        </Callout>
      </GuideStep>
      <GuideStep number={2} title="Masking and other options">
        <p>
          Authorization, cookies, API keys, passwords and tokens are replaced by <Mono>******</Mono> on the phone,
          before anything is saved. Copy only the options you need, each one has a default:
        </p>
        <CodeBlock label="MyApp.kt" code={code.androidOptionsCode} />
        <Callout tone="warning">
          Payment apps: set <Mono>captureBodies = false</Mono> to send no request and response bodies at all.
        </Callout>
      </GuideStep>
    </>
  );
}

function AnalyticsSection() {
  return (
    <>
      <GuideStep number={1} title="Already on">
        <p>App opens, sessions and Activity screens are logged without any code.</p>
      </GuideStep>
      <GuideStep number={2} title="Log your own events">
        <p>
          Works on any thread. Names use letters, digits and <Mono>_</Mono> (at most 40 characters). Values can be
          String, Int, Long, Double, Float or Boolean.
        </p>
        <CodeBlock label="Kotlin" code={code.androidEventCode} />
      </GuideStep>
      <GuideStep number={3} title="Track Compose screens and Fragments">
        <p>With Navigation Compose, one listener covers every screen:</p>
        <CodeBlock label="MainActivity.kt" code={code.androidNavigationCode} />
        <p>Without it, one line per screen. In a Fragment, make the same call in <Mono>onResume</Mono>.</p>
        <CodeBlock label="CartScreen.kt" code={code.androidScreenCode} />
      </GuideStep>
      <GuideStep number={4} title="Watch events live">
        <p>
          Open the user → <b>Debug view</b> and switch <b>Debug</b> on. The phone notices it with its next upload, then
          events appear live. They are still counted in Analytics.
        </p>
      </GuideStep>
    </>
  );
}

function CrashesSection({ projectId }: SectionProps) {
  return (
    <>
      <GuideStep number={1} title="Crash reporting is already on">
        <p>
          A crash is saved on the phone and sent the <b>next time the app opens</b>. It works next to Crashlytics or
          Sentry. Crashes in native (C/C++) code are not reported.
        </p>
      </GuideStep>
      <GuideStep number={2} title="Readable release builds: the mapping file">
        <p>
          Release builds are usually shrunk by R8, which renames classes to names like <Mono>a.b</Mono>. The Gradle
          script from the Projects tab (step 3) uploads each build&apos;s <Mono>mapping.txt</Mono> by itself:
        </p>
        <CodeBlock label="Terminal" code={code.androidReleaseBuildCode} />
        <p>
          The output shows <Mono>API Observability: mapping file uploaded</Mono>, and the build is listed in{" "}
          <ProjectLink projectId={projectId} page="/settings">Settings → Debug symbols</ProjectLink>. A crash that arrives
          first becomes readable by itself after the upload.
        </p>
        <Callout>
          The upload never fails a build. On a build server set <Mono>APIOBS_API_KEY</Mono> and <Mono>APIOBS_URL</Mono>{" "}
          if the config file is not there.
        </Callout>
      </GuideStep>
      <GuideStep number={3} title="Test with a crash">
        <CodeBlock label="Kotlin" code={code.androidCrashTestCode} />
        <p>Tap it, then open the app again. The crash shows class, function, file and line.</p>
      </GuideStep>
    </>
  );
}

function PerformanceSection() {
  return (
    <>
      <GuideStep number={1} title="It is already on">
        <p>
          Memory, CPU and battery are measured in the background. Turn it off with{" "}
          <Mono>trackPerformance = false</Mono> in <Mono>APIObservabilityConfig</Mono>.
        </p>
      </GuideStep>
      <GuideStep number={2} title="What each tab shows">
        <ul className="space-y-2">
          <li><b>Memory</b>: memory per minute and per screen, spikes, and warnings from Android.</li>
          <li><b>CPU</b>: CPU per minute and per screen, busy threads and frozen screens (2 s or more) with file and line.</li>
          <li><b>Battery</b>: drain per hour and per screen, power saving mode, heat.</li>
          <li><b>Leaks</b>: Activities that are still in memory after they were closed.</li>
        </ul>
        <Callout>Release builds need the mapping file for file and line, see the Crashlytics tab.</Callout>
      </GuideStep>
    </>
  );
}

function SourceSection({ projectId }: SectionProps) {
  return (
    <>
      <GuideStep number={1} title="Turn it on in Settings">
        <p>
          Turn on <b>Upload source code at archive</b> in the project&apos;s{" "}
          <ProjectLink projectId={projectId} page="/settings">Settings</ProjectLink>. The Gradle script then sends the{" "}
          <Mono>.kt</Mono> and <Mono>.java</Mono> files with each release build, and crash pages show the code around the
          problem.
        </p>
        <Callout>
          Never uploaded: build folders, tests, and files that look like they hold a key, token or password. The script
          prints which files it skipped.
        </Callout>
      </GuideStep>
      <GuideStep number={2} title="Optional: exclude more with .obsignore">
        <p>Put the file in the project folder, next to <Mono>settings.gradle</Mono>:</p>
        <CodeBlock label=".obsignore" code={code.androidObsignoreExample} />
      </GuideStep>
    </>
  );
}

function ReleasesSection({ projectId }: SectionProps) {
  return (
    <GuideStep number={1} title="Nothing to set up">
      <p>
        With the Gradle script from the Projects tab (step 3), every release build appears on the{" "}
        <ProjectLink projectId={projectId} page="/releases">Releases page</ProjectLink>: version, version code, last git
        commit and its author, and how many crashes came from that build.
      </p>
      <CodeBlock label="Terminal" code={code.androidReleaseBuildCode} />
    </GuideStep>
  );
}

function PlayerSection() {
  return (
    <>
      <GuideStep number={1} title="Attach the observer to each ExoPlayer">
        <p>
          One line per Media3 player. The video&apos;s ID and title come from the MediaItem, so set them for clearer rows.
        </p>
        <CodeBlock label="Kotlin" code={code.androidPlayerCode} />
        <Callout>
          Not observed: <Mono>MediaPlayer</Mono>, <Mono>VideoView</Mono> and the old{" "}
          <Mono>com.google.android.exoplayer2</Mono>.
        </Callout>
      </GuideStep>
      <GuideStep number={2} title="When it appears">
        <p>
          A playback is sent when it ends: finished, replaced, player released or app closed. Tokens and query values are
          removed from every URL on the phone.
        </p>
      </GuideStep>
    </>
  );
}

function UserLogsSection({ projectId }: SectionProps) {
  return (
    <>
      <GuideStep number={1} title="Setup: set the user, then just log">
        <p>
          Everything the app writes to Logcat (<Mono>Log.d</Mono>, Timber, <Mono>println</Mono>) appears in the user&apos;s{" "}
          <b>Realtime logs</b> and <b>Saved logs</b>. Open the{" "}
          <ProjectLink projectId={projectId} page="">users list</ProjectLink>, choose <b>Android</b> and click a user.
        </p>
        <CodeBlock label="Kotlin" code={code.androidUserCode} />
      </GuideStep>
      <GuideStep number={2} title="Release builds without Logcat (optional)">
        <p>Many apps remove their log calls in release builds. These lines always arrive:</p>
        <CodeBlock label="Kotlin" code={code.androidLogCode} />
      </GuideStep>
      <GuideStep number={3} title="Turn the SDK on only for some users (optional)">
        <p>
          Your app decides. Call <Mono>APIObservability.start(context)</Mono> only for users who should be monitored, and{" "}
          <Mono>APIObservability.stop()</Mono> to turn everything off again.
        </p>
      </GuideStep>
    </>
  );
}
