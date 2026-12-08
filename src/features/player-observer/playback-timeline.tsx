import { cn } from "@/lib/utils/cn";
import { eventLabel, eventTone, formatOffset } from "@/lib/utils/player-observer";
import type { PlayerPlaybackDetail } from "@/types";

const TONE_DOT = {
  red: "bg-red-500",
  yellow: "bg-amber-400",
  muted: "bg-zinc-300",
} as const;

const TONE_TEXT = {
  red: "text-red-700 font-medium",
  yellow: "text-amber-700 font-medium",
  muted: "text-ink-faint",
} as const;

/** Key events in time order, so you can see what happened just before a problem. */
export function PlaybackTimeline({ playback }: { playback: PlayerPlaybackDetail }) {
  if (playback.events.length === 0) {
    return <p className="text-sm text-ink-faint">No timeline was sent for this playback.</p>;
  }
  return (
    <section aria-label="Timeline">
      <h4 className="mb-2 text-sm font-semibold">Timeline</h4>
      <ol className="relative space-y-2 border-l border-line pl-4">
        {playback.events.map((event, index) => {
          const tone = eventTone(event, playback);
          return (
            <li key={`${event.type}-${event.atMs}-${index}`} className="relative text-sm">
              <span aria-hidden className={cn("absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full", tone ? TONE_DOT[tone] : "bg-brand")} />
              <span className="mr-2 inline-block w-14 font-mono text-xs text-ink-faint">{formatOffset(event.atMs)}</span>
              <span className={cn(tone && TONE_TEXT[tone])}>{eventLabel(event)}</span>
              {event.detail && <span className="block pl-16 text-xs text-ink-soft">{event.detail}</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
