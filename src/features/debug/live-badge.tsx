import { cn } from "@/lib/utils/cn";

/** Pulsing dot that says if a live feed is running. Used by the Debug view and Realtime logs. */
export function LiveBadge({ state }: { state: "live" | "paused" | "retrying" }) {
  const styles = { live: "bg-emerald-500", paused: "bg-zinc-400", retrying: "bg-amber-500" }[state];
  const text = { live: "Live", paused: "Paused", retrying: "Reconnecting..." }[state];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft" aria-live="polite">
      <span className={cn("h-2 w-2 rounded-full", styles, state !== "paused" && "animate-pulse")} /> {text}
    </span>
  );
}
