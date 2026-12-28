import { obsignoreExample, sourcePostActionCode, sourceUploadCode, type GuideValues } from "./guide-snippets";
import { aiSourcePostActionCode } from "./ai-integration-guide";
import { Callout, CodeBlock, GuideStep, Mono } from "./guide-blocks";

/** Source code snippets next to issues, and the AI "Explain and suggest a fix" button. */
export function SourceGuide({ values, projectId }: { values: GuideValues; projectId: string | null }) {
  const settingsLink = projectId ? `/projects/${projectId}/settings` : null;
  return (
    <ol className="space-y-6">
      <GuideStep number={1} title="What it does, and what is never uploaded">
        <p>
          With your source uploaded, crash and performance pages show the lines around the problem, and clicking an app
          frame in the stack shows its code. Only <Mono>.swift .m .mm .h .c .cpp</Mono> files are sent, linked to the
          build&apos;s dSYM UUIDs. Unchanged files are never sent twice.
        </p>
        <Callout>
          Never uploaded: <Mono>Pods</Mono>, <Mono>Carthage</Mono>, <Mono>.build</Mono>, <Mono>DerivedData</Mono>,{" "}
          <Mono>build</Mono>, test folders, <Mono>.git</Mono>, plists (including <Mono>GoogleService-Info.plist</Mono>),
          <Mono>.xcconfig</Mono>, <Mono>.env</Mono> files, <Mono>.p12</Mono> / <Mono>.pem</Mono> keys. A file that looks
          like it holds a secret (a private key, a hard-coded key/token/password, a long hex or base64 string) is
          skipped and the script prints why.
        </Callout>
      </GuideStep>

      <GuideStep number={2} title="Turn it on in Settings">
        <p>
          Source upload is <b>off</b> by default. Turn on <b>Upload source code at archive</b> in{" "}
          {settingsLink ? (
            <a href={settingsLink} className="font-medium text-brand hover:underline">
              this project&apos;s Settings
            </a>
          ) : (
            "the project's Settings"
          )}
          . Until then the server refuses uploads (403).
        </p>
      </GuideStep>

      <GuideStep number={3} title="Add upload-source.sh next to the dSYM upload">
        <p>
          Keep the dSYM Run Script from the Crashlytics tab. Then in Xcode: <b>Edit Scheme → Archive → Post-actions → +
          → New Run Script Action</b>, set <b>Provide build settings from</b> to your app, and paste:
        </p>
        <CodeBlock label="Archive post-action (Swift package)" code={aiSourcePostActionCode} />
        <p>Or, if you use the SDK folder:</p>
        <CodeBlock label="Archive post-action (SDK folder)" code={sourcePostActionCode} />
        <p>
          It reads <Mono>API_KEY</Mono> and <Mono>BASE_URL</Mono> from <Mono>APIObservability-Info.plist</Mono>, like
          the dSYM upload, and never fails an archive. To upload an archive by hand:
        </p>
        <CodeBlock label="Terminal" code={sourceUploadCode(values)} />
      </GuideStep>

      <GuideStep number={4} title="Optional: exclude more with .obsignore">
        <p>
          Put a <Mono>.obsignore</Mono> file in the project folder (SRCROOT). Each line is a path pattern that is never
          uploaded.
        </p>
        <CodeBlock label=".obsignore" code={obsignoreExample} />
      </GuideStep>

      <GuideStep number={5} title="The AI button: Explain and suggest a fix">
        <p>
          On a crash or performance issue, <b>Explain and suggest a fix</b> gives a likely cause, a confidence level and
          at least two fixes with code, plus links to similar public issues (Stack Overflow, GitHub). The answer is kept,
          so opening the issue again costs nothing; <b>Ask again</b> works after 10 minutes.
        </p>
        <p>
          The button appears only when the server has an AI key and <b>AI fix suggestions</b> is on in Settings (on by
          default). For a free key, sign in at{" "}
          <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" className="font-medium text-brand hover:underline">
            console.groq.com/keys
          </a>{" "}
          and set it as <Mono>GROQ_API_KEY</Mono> on the server (e.g. Render → Environment). <Mono>GEMINI_API_KEY</Mono>{" "}
          is used as a backup.
        </p>
        <Callout tone="warning">
          Privacy: only about 20 lines around the problem are sent to the AI, after removing string values, emails, URLs
          with parameters, long tokens and anything assigned to a key / secret / token / password. Always check a
          suggestion before applying it.
        </Callout>
      </GuideStep>
    </ol>
  );
}
