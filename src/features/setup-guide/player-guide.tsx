import { playerObserverCode, type GuideValues } from "./guide-snippets";
import { Callout, CodeBlock, GuideStep, Mono } from "./guide-blocks";

/** Player Observer: every AVPlayer playback per user, green / yellow / red. */
export function PlayerGuide({ values, projectId }: { values: GuideValues; projectId: string | null }) {
  const pageLink = projectId ? `/projects/${projectId}/player` : null;
  return (
    <ol className="space-y-6">
      <GuideStep number={1} title="What it shows">
        <p>
          The{" "}
          {pageLink ? (
            <a href={pageLink} className="font-medium text-brand hover:underline">Player Observer page</a>
          ) : (
            "Player Observer page"
          )}{" "}
          lists the users who played a video, with a search box. Open a user to see each playback: content ID, title,
          URL (tokens removed), screen, startup time, buffering, and the player&apos;s error explained in plain words.
          Red = the player gave an error, yellow = long buffering (one buffer over 5 s or over 15 s in total), green =
          normal.
        </p>
      </GuideStep>

      <GuideStep number={2} title="Setup: automatic, plus two optional lines">
        <p>
          Every <Mono>AVPlayer</Mono> (also <Mono>AVPlayerViewController</Mono> and SwiftUI <Mono>VideoPlayer</Mono>) is
          tracked once analytics is started. Add the user ID and a content name for clearer rows:
        </p>
        <CodeBlock label="Swift" code={playerObserverCode(values)} />
        <Callout>
          Without <Mono>setUserId</Mono> the user is shown as a guest with the SDK&apos;s device ID. Screens come from the
          same screen tracking as Analytics (<Mono>.trackScreen(&quot;Home&quot;)</Mono> in SwiftUI).
        </Callout>
      </GuideStep>

      <GuideStep number={3} title="When it appears">
        <p>
          A playback is uploaded once, when it ends (video finished, replaced, player closed, app sent to background).
          If the app is killed during a video, it is sent on the next launch. Playbacks are kept for 10 days.
        </p>
      </GuideStep>

      <GuideStep number={4} title="Data and privacy">
        <p>
          No per-second logs: one small row per playback with at most 30 key events. Query strings and token-like path
          parts are removed from every URL on the device and again on the server. Nothing from the video stream itself is
          uploaded.
        </p>
      </GuideStep>
    </ol>
  );
}
