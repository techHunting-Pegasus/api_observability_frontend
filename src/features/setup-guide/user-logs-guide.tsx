import { sdkSwitchCode, userLogsCode } from "./guide-snippets";
import { Callout, CodeBlock, GuideStep, Mono } from "./guide-blocks";

/** Users list, Realtime logs, Saved logs, and turning the SDK on per user. */
export function UserLogsGuide({ projectId }: { projectId: string | null }) {
  return (
    <ol className="space-y-6">
      <GuideStep number={1} title="What it shows">
        <p>
          A project opens as a{" "}
          {projectId ? (
            <a href={`/projects/${projectId}`} className="font-medium text-brand hover:underline">users list</a>
          ) : (
            "users list"
          )}
          : user ID, email, IP and location. Open a user to see every page with only that user&apos;s data, plus{" "}
          <b>Realtime logs</b> (lines as they happen) and <b>Saved logs</b> (the last 7 days).
        </p>
      </GuideStep>

      <GuideStep number={2} title="Setup: set the user, then just print">
        <p>Logs are on once analytics is started. The email comes from <Mono>appUserEmail</Mono> of the API logs setup.</p>
        <CodeBlock label="Swift" code={userLogsCode} />
        <Callout>
          API calls, events, screens, player states and crashes are added to the same list by the SDK. Turn the feature
          off with <Mono>captureLogs: false</Mono> in <Mono>APIAnalyticsConfiguration</Mono>.
        </Callout>
      </GuideStep>

      <GuideStep number={3} title="Turn the SDK on only for some users (optional)">
        <p>
          Your app decides, for example from your server, remote config or a silent push. While the SDK is off, nothing is
          captured or sent. Save the last answer, so the next launch can use it at once.
        </p>
        <CodeBlock label="Swift" code={sdkSwitchCode} />
      </GuideStep>

      <GuideStep number={4} title="Debug toggle">
        <p>
          In a user&apos;s <b>Debug view</b>, switch <b>Debug</b> on to see that user&apos;s events within seconds. They
          are also counted in Analytics. The app must be open; it learns about the change with its next log line.
        </p>
      </GuideStep>

      <GuideStep number={5} title="Data and privacy">
        <p>
          Passwords, tokens, cookies and API keys are replaced by ****** on the device, by pattern. That is a safety net:
          do not print secrets. At most 200 lines per second are kept, and an offline device keeps up to 5 MB.
        </p>
      </GuideStep>
    </ol>
  );
}
