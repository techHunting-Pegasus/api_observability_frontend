import { releaseReportCode, type GuideValues } from "./guide-snippets";
import { Callout, CodeBlock, GuideStep, Mono } from "./guide-blocks";

/** Release Monitor: every Xcode Archive listed with the commit it came from. */
export function ReleasesGuide({ values, projectId }: { values: GuideValues; projectId: string | null }) {
  const releasesLink = projectId ? `/projects/${projectId}/releases` : null;
  return (
    <ol className="space-y-6">
      <GuideStep number={1} title="What it shows">
        <p>
          Every <b>Product → Archive</b> appears on the{" "}
          {releasesLink ? (
            <a href={releasesLink} className="font-medium text-brand hover:underline">
              Releases page
            </a>
          ) : (
            "Releases page"
          )}{" "}
          with the app version and build number, the last git commit (hash, message, date and time), its author&apos;s
          name and email, the branch, when it was archived and uploaded, and how many crash and performance reports came
          from that exact build.
        </p>
      </GuideStep>

      <GuideStep number={2} title="Setup: nothing new">
        <p>
          The dSYM Run Script phase from the Crashlytics tab (<Mono>run-dsym-upload</Mono>) reports each Archive by itself,
          in the background. Ordinary builds and Runs are not reported. Log:{" "}
          <Mono>~/Library/Logs/APIObservability/release.log</Mono>.
        </p>
        <Callout>
          Archiving the same version and build again updates that one entry (newest commit wins). A project without git is
          still listed, with version and build only. Uncommitted changes at archive time are marked on the entry.
        </Callout>
      </GuideStep>

      <GuideStep number={3} title="By hand or from CI">
        <CodeBlock label="Terminal" code={releaseReportCode(values)} />
      </GuideStep>

      <GuideStep number={4} title="Privacy">
        <p>
          The author email is personal data. Turn off <b>Record commit author email on releases</b> in the project&apos;s
          Settings and the server drops it before saving.
        </p>
      </GuideStep>
    </ol>
  );
}
