import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { frameLocation, frameTitle, symbolicationNote } from "@/lib/utils/crash-frames";
import { canShowSource } from "@/lib/utils/source-snippet";
import type { CrashReport } from "@/types";

/** What the stack view needs; crash and performance reports both have it. */
type StackSource = Pick<CrashReport, "platform" | "frames" | "symbolicationStatus" | "missingUuids">;

/**
 * The crashed thread's stack, top frame first. App frames are highlighted
 * because that is where the bug usually is; system frames are dimmed.
 * With `onSelectFrame`, app frames become clickable (to show their source);
 * without it the stack looks and behaves as before.
 */
export function StackTrace({
  report,
  onSelectFrame,
  selectedFrame,
}: {
  report: StackSource;
  onSelectFrame?: (index: number) => void;
  selectedFrame?: number | null;
}) {
  const note = symbolicationNote(report);
  const frames = report.frames ?? [];

  return (
    <div className="space-y-3">
      {note && (
        <p className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {note}
        </p>
      )}
      {frames.length === 0 ? (
        <p className="text-sm text-ink-soft">No stack frames yet.</p>
      ) : (
        <ol className="divide-y divide-line overflow-hidden rounded-md border border-line font-mono text-xs">
          {frames.map((frame, index) => {
            const location = frameLocation(frame);
            const clickable = !!onSelectFrame && canShowSource(frame);
            return (
              <li
                key={index}
                className={cn(
                  "flex gap-3 px-3 py-2",
                  frame.inApp ? "bg-white" : "bg-canvas/60 text-ink-faint",
                  clickable && "cursor-pointer hover:bg-brand-soft/60",
                  clickable && selectedFrame === index && "bg-brand-soft",
                )}
                onClick={clickable ? () => onSelectFrame(index) : undefined}
                onKeyDown={clickable ? (event) => event.key === "Enter" && onSelectFrame(index) : undefined}
                tabIndex={clickable ? 0 : undefined}
                title={clickable ? "Show the source of this frame" : undefined}
              >
                <span className="w-6 shrink-0 text-right text-ink-faint">{index}</span>
                <span className="w-32 shrink-0 truncate" title={frame.imageName ?? undefined}>
                  {frame.imageName ?? "?"}
                </span>
                <span className="min-w-0 flex-1 break-all">
                  <span className={cn(frame.inApp && "font-semibold text-ink")}>{frameTitle(frame)}</span>
                  {location && <span className="ml-2 text-brand">{location}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
