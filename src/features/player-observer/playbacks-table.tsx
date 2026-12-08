import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";
import { formatSeconds, formatWatchTime } from "@/lib/utils/player-observer";
import type { PlayerPlaybackRow } from "@/types";
import { ROW_EDGE, StatusDot } from "./status-dot";

/** One row per playback with only the important data. Click a row for details. */
export function PlaybacksTable({ rows, onOpen }: { rows: PlayerPlaybackRow[]; onOpen: (id: string) => void }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white">
      <table className="w-full min-w-[1040px] text-left text-sm">
        <thead className="border-b border-line bg-canvas/60 text-xs text-ink-soft">
          <tr>
            <th className="px-4 py-2.5 font-medium">Content</th>
            <th className="px-3 py-2.5 font-medium">URL</th>
            <th className="px-3 py-2.5 font-medium">Screen</th>
            <th className="px-3 py-2.5 font-medium">Started · watched</th>
            <th className="px-3 py-2.5 text-right font-medium">Startup</th>
            <th className="px-3 py-2.5 font-medium">Buffering</th>
            <th className="px-4 py-2.5 font-medium">Error</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr
              key={row.id}
              tabIndex={0}
              onClick={() => onOpen(row.id)}
              onKeyDown={(event) => event.key === "Enter" && onOpen(row.id)}
              className="cursor-pointer align-top hover:bg-canvas/60 focus:bg-canvas/60 focus:outline-none"
            >
              <td className={cn("max-w-[240px] border-l-4 px-4 py-3", ROW_EDGE[row.status])}>
                <div className="flex items-center gap-2">
                  <StatusDot status={row.status} />
                  <span className="truncate font-medium">{row.title ?? row.contentId ?? "Untitled video"}</span>
                </div>
                {row.contentId && <span className="ml-[18px] block truncate text-xs text-ink-faint">{row.contentId}</span>}
              </td>
              <td className="max-w-[220px] px-3 py-3">
                <span className="block truncate font-mono text-xs text-ink-soft" title={row.url}>{row.url}</span>
              </td>
              <td className="max-w-[180px] truncate px-3 py-3 text-ink-soft" title={row.screen ?? undefined}>{row.screen ?? "—"}</td>
              <td className="whitespace-nowrap px-3 py-3 text-ink-soft">
                {formatDateTime(row.startedAt)}
                <span className="block text-xs text-ink-faint">{formatWatchTime(row.watchMs)}</span>
              </td>
              <td className="px-3 py-3 text-right tabular-nums text-ink-soft">{formatSeconds(row.startupMs)}</td>
              <td className={cn("whitespace-nowrap px-3 py-3", row.status === "yellow" ? "text-amber-700" : "text-ink-soft")}>
                {row.bufferCount === 0 ? "None" : `${row.bufferCount}× · ${formatSeconds(row.bufferTotalMs)}`}
                {row.bufferCount > 0 && <span className="block text-xs text-ink-faint">longest {formatSeconds(row.longestBufferMs)}</span>}
              </td>
              <td className="max-w-[240px] px-4 py-3">
                {row.errorTitle ? <span className="text-red-700">{row.errorTitle}</span> : <span className="text-ink-faint">—</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
