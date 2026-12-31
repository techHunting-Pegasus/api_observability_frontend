"use client";
import { useState } from "react";
import { Eraser, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { LiveBadge } from "@/features/debug/live-badge";
import { formatCount } from "@/lib/utils/format";
import { NO_LOG_FILTER, filterLogs } from "@/lib/utils/user-logs";
import { LogFilterBar } from "./log-filter-bar";
import { useRealtimeLogs } from "./use-realtime-logs";
import { UserLogRow } from "./user-log-row";
import type { UserRef } from "@/lib/platforms";

/** Realtime logs tab: what this user's app prints and does right now, newest on top. */
export function RealtimeLogs({ projectId, userRef }: { projectId: string; userRef: UserRef }) {
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState(NO_LOG_FILTER);
  const { logs, error, reconnecting, reload, clearScreen } = useRealtimeLogs(projectId, userRef, paused);

  if (error) {
    return <ErrorState error={error} title="Unable to load realtime logs" description="The logs of this user could not be loaded." onRetry={reload} />;
  }
  if (!logs) return <Skeleton className="h-64 w-full" />;

  const visible = filterLogs(logs, filter);
  return (
    <div className="space-y-3">
      <LogFilterBar filter={filter} onChange={setFilter} />
      <Card bodyClassName="p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
          <LiveBadge state={paused ? "paused" : reconnecting ? "retrying" : "live"} />
          <span className="text-xs text-ink-faint">{formatCount(visible.length)} lines</span>
          <div className="ml-auto flex gap-2">
            <Button onClick={() => setPaused((value) => !value)}>
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />} {paused ? "Resume" : "Pause"}
            </Button>
            <Button onClick={clearScreen} disabled={logs.length === 0} title="Empties this screen only. The lines stay in Saved logs.">
              <Eraser className="h-3.5 w-3.5" /> Clear screen
            </Button>
          </div>
        </div>
        {visible.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium">{logs.length === 0 ? "Waiting for logs..." : "No line matches these filters"}</p>
            <p className="mt-1 text-xs text-ink-soft">While this user has the app open, new lines show up here within a few seconds.</p>
          </div>
        ) : (
          <ul className="max-h-[70vh] divide-y divide-line/60 overflow-y-auto">
            {visible.map((log) => (
              <UserLogRow key={log.id} log={log} showDate={false} />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
