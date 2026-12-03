import { performanceConfigCode, type GuideValues } from "./guide-snippets";
import { Callout, CodeBlock, GuideStep, Mono } from "./guide-blocks";

/** What each Performance tab shows and how exact its "where in the code" is. */
const TAB_DETAILS: { tab: string; shows: string; exactness: string }[] = [
  {
    tab: "Memory",
    shows: "Memory per minute and per screen, memory spikes, iOS memory warnings, memory hotspots.",
    exactness: "Spikes and warnings show what was running; the exact allocating line needs performanceProfiling.",
  },
  {
    tab: "CPU",
    shows: "CPU per minute and per screen, high-CPU hotspots, main-thread hangs (2 s or more).",
    exactness: "Exact function and line for hotspots and hangs.",
  },
  {
    tab: "Battery",
    shows: "Battery drain per hour and per screen, Low Power Mode, thermal state.",
    exactness: "Per screen only: iOS gives no per-line battery data.",
  },
  {
    tab: "Leaks",
    shows: "Screens (view controllers) still in memory 3 s after they were closed.",
    exactness: "Exact class, the file:line where it is defined and the file:line where it was created.",
  },
];

/** Performance monitoring: on by default, the two flags, dSYMs and what each tab means. */
export function PerformanceGuide({ values, projectId }: { values: GuideValues; projectId: string | null }) {
  const crashlyticsLink = projectId ? `/docs?project=${projectId}&tab=crashlytics` : "/docs?tab=crashlytics";
  return (
    <ol className="space-y-6">
      <GuideStep number={1} title="It is already on">
        <p>
          After <Mono>APIAnalytics.shared.start</Mono> (Projects tab, step 5), memory, CPU, battery, hangs and leaks
          are monitored in the background, because <Mono>autoTrackPerformance</Mono> is <Mono>true</Mono> by default.
          No extra code is needed.
        </p>
      </GuideStep>

      <GuideStep number={2} title="Optional: the two flags">
        <p>
          <Mono>autoTrackPerformance</Mono> (default <Mono>true</Mono>): set <Mono>false</Mono> to turn it all off.{" "}
          <Mono>performanceProfiling</Mono> (default <Mono>false</Mono>): turn on only in Debug / TestFlight builds to get
          the exact file:line that allocated memory.
        </p>
        <CodeBlock label="MyApp.swift" code={performanceConfigCode(values)} />
        <Callout tone="warning">
          Never enable <Mono>performanceProfiling</Mono> in App Store builds: it uses an undocumented iOS memory hook.
        </Callout>
      </GuideStep>

      <GuideStep number={3} title="Upload dSYMs">
        <p>
          Class, file and line come from the build&apos;s dSYM file, like for crashes. Set up the automatic upload once in{" "}
          <a href={crashlyticsLink} className="font-medium text-brand hover:underline">
            Crashlytics, steps 2 to 5
          </a>
          . Without it, problems still appear, but only as memory addresses.
        </p>
      </GuideStep>

      <GuideStep number={4} title="What each tab shows">
        <ul className="space-y-2">
          {TAB_DETAILS.map((detail) => (
            <li key={detail.tab}>
              <b>{detail.tab}</b>: {detail.shows} <span className="text-ink-faint">{detail.exactness}</span>
            </li>
          ))}
        </ul>
      </GuideStep>

      <GuideStep number={5} title="Overhead">
        <p>
          One sample per minute, a cheap check every 5 s and a 1 s hang-watchdog ping, all on a background queue (the
          main thread only answers the ping). Data is saved on the phone and uploaded every 5 minutes. No user content
          is collected: only numbers, class and screen names, and code addresses.
        </p>
      </GuideStep>
    </ol>
  );
}
