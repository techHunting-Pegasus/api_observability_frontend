import {
  analyticsFullConfigCode,
  debugToggleCode,
  logEventCode,
  swiftUIScreenCode,
  uikitScreenCode,
  type GuideValues,
} from "./guide-snippets";
import { Callout, CodeBlock, GuideStep, Mono } from "./guide-blocks";

const AUTOMATIC_EVENTS = [
  "first_open",
  "app_open",
  "app_update",
  "session_start",
  "session_end",
  "screen_view",
  "screen_duration",
  "user_engagement",
  "app_background",
  "app_crash",
];

/** Analytics: automatic events, custom events, screens and the debug view. */
export function AnalyticsGuide({ values }: { values: GuideValues }) {
  return (
    <ol className="space-y-6">
      <GuideStep number={1} title="Start analytics">
        <p>
          Done in <b>Projects</b> tab step 5 (<Mono>APIAnalytics.shared.start</Mono>, on the main thread at launch). These
          events are then logged for you, with no extra code:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {AUTOMATIC_EVENTS.map((name) => (
            <Mono key={name}>{name}</Mono>
          ))}
        </div>
      </GuideStep>

      <GuideStep number={2} title="Log your own events">
        <p>Call this anywhere (any thread). Values can be String, Int, Double or Bool.</p>
        <CodeBlock label="Swift" code={logEventCode} />
      </GuideStep>

      <GuideStep number={3} title="Track screens">
        <p>SwiftUI needs one modifier per screen:</p>
        <CodeBlock label="HomeView.swift" code={swiftUIScreenCode} />
        <p>UIKit view controllers are tracked automatically:</p>
        <CodeBlock label="Swift" code={uikitScreenCode} />
      </GuideStep>

      <GuideStep number={4} title="Test with the live Debug view">
        <p>
          With <Mono>debug: true</Mono> every event is sent at once and appears live under <b>Debug view</b>, named by{" "}
          <Mono>debugDeviceName</Mono>.
        </p>
        <Callout tone="warning">
          Debug events are <b>not counted</b> on the Analytics page. If Analytics shows 0 while Debug view shows events,
          you are in debug mode. Use <Mono>debug: true</Mono> only in DEBUG builds (as in step 5).
        </Callout>
        <CodeBlock label="Swift" code={debugToggleCode} />
      </GuideStep>

      <GuideStep number={5} title="All options">
        <CodeBlock label="MyApp.swift" code={analyticsFullConfigCode(values)} />
      </GuideStep>
    </ol>
  );
}
