import type { PlaybackStatus } from "@/types";
import { cn } from "@/lib/utils/cn";
import { STATUS_LABEL } from "@/lib/utils/player-observer";

const DOT: Record<PlaybackStatus, string> = {
  green: "bg-emerald-500",
  yellow: "bg-amber-400",
  red: "bg-red-500",
};

/** Left border tint of a row, so the worst rows stand out when scanning. */
export const ROW_EDGE: Record<PlaybackStatus, string> = {
  green: "border-l-emerald-400",
  yellow: "border-l-amber-400",
  red: "border-l-red-500",
};

/** Coloured dot plus a text label, so the status never depends on colour alone. */
export function StatusDot({ status, showLabel = false }: { status: PlaybackStatus; showLabel?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-ink-soft" title={STATUS_LABEL[status]}>
      <span aria-hidden className={cn("h-2.5 w-2.5 rounded-full", DOT[status])} />
      {showLabel ? STATUS_LABEL[status] : <span className="sr-only">{STATUS_LABEL[status]}</span>}
    </span>
  );
}

/** "9 · 2 · 1" green / yellow / red counts as a small stacked bar. */
export function HealthBar({ green, yellow, red }: { green: number; yellow: number; red: number }) {
  const total = Math.max(1, green + yellow + red);
  const part = (count: number) => `${(count / total) * 100}%`;
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-2 w-24 overflow-hidden rounded-full bg-line" aria-hidden>
        <span className="bg-emerald-500" style={{ width: part(green) }} />
        <span className="bg-amber-400" style={{ width: part(yellow) }} />
        <span className="bg-red-500" style={{ width: part(red) }} />
      </div>
      <span className="whitespace-nowrap text-xs tabular-nums text-ink-soft">
        {green} normal · {yellow} slow · {red} error
      </span>
    </div>
  );
}
