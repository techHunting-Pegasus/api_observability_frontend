import { customSessionCode, logsFullConfigCode, type GuideValues } from "./guide-snippets";
import { Callout, CodeBlock, GuideStep, Mono } from "./guide-blocks";

/** API request logs: what is captured, masking and options. */
export function LogsGuide({ values }: { values: GuideValues }) {
  return (
    <ol className="space-y-6">
      <GuideStep number={1} title="Start request logging">
        <p>
          Done in <b>Projects</b> tab step 5. After <Mono>APIObservability.shared.start(...)</Mono>, every request made
          with <Mono>URLSession.shared</Mono> (and libraries built on it) is captured: URL, method, status, time, headers
          and bodies. Logs are sent in the background in small batches and kept on disk if the app is offline.
        </p>
      </GuideStep>

      <GuideStep number={2} title="Capture your own URLSession (if you create one)">
        <p>
          Sessions made with <Mono>URLSession(configuration:)</Mono> are not captured automatically. Wrap their
          configuration once, before creating the session:
        </p>
        <CodeBlock label="NetworkClient.swift" code={customSessionCode} />
        <Callout>Alamofire: pass the wrapped configuration to <Mono>Session(configuration:)</Mono> the same way.</Callout>
      </GuideStep>

      <GuideStep number={3} title="Hide passwords and tokens (masking)">
        <p>
          These are masked by default (shown as <Mono>***</Mono>): headers <Mono>Authorization</Mono>,{" "}
          <Mono>Cookie</Mono>, <Mono>X-API-Key</Mono>, tokens, and body fields like <Mono>password</Mono>,{" "}
          <Mono>token</Mono>, <Mono>access_token</Mono>, <Mono>secret</Mono>. Add your own with{" "}
          <Mono>sensitiveHeaders</Mono> and <Mono>sensitiveBodyKeys</Mono> (step 4). Names are not case-sensitive.
        </p>
        <Callout tone="warning">
          To send no bodies at all (e.g. payment apps), set <Mono>uploadRequestBody: false</Mono> and{" "}
          <Mono>uploadResponseBody: false</Mono>.
        </Callout>
      </GuideStep>

      <GuideStep number={4} title="All options">
        <p>
          Copy only what you need; every option has a default. Keep the order: Swift requires the arguments in this
          order.
        </p>
        <CodeBlock label="MyApp.swift" code={logsFullConfigCode(values)} />
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <Mono>ignoredHosts</Mono> / <Mono>includedHosts</Mono>: exact host names to skip, or the only ones to capture.
          </li>
          <li>
            <Mono>appUserId</Mono>, <Mono>appUserEmail</Mono>: the user already logged in at launch (Projects tab, step 6).
          </li>
          <li>
            <Mono>log…</Mono> flags only change the Xcode console; <Mono>upload…</Mono> flags change what is sent.
          </li>
        </ul>
      </GuideStep>

      <GuideStep number={5} title="Before release">
        <p>
          Set <Mono>logToConsole: false</Mono> so request bodies are not printed into device logs. Then make one request
          open the user in the dashboard, and check it appears under <b>Logs</b> with the masked values.
        </p>
      </GuideStep>
    </ol>
  );
}
