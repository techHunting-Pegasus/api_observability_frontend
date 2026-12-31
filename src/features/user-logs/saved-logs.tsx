"use client";
import { useState } from "react";
import { RefreshCw, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { useDebounced } from "@/hooks/use-debounced";
import { cn } from "@/lib/utils/cn";
import { NO_LOG_FILTER } from "@/lib/utils/user-logs";
import { LogFilterBar } from "./log-filter-bar";
import { useSavedLogs } from "./use-saved-logs";
import { UserLogRow } from "./user-log-row";
import type { UserRef } from "@/lib/platforms";

/** Saved logs tab: this user's lines from the last days, with search on the server. */
export function SavedLogs({ projectId, userRef }: { projectId: string; userRef: UserRef }) {
  const [filter, setFilter] = useState(NO_LOG_FILTER);
  // The request changes only after typing pauses.
  const q = useDebounced(filter.q.trim(), 300);
  const { logs, loading, error, hasOlder, loadOlder, reload } = useSavedLogs(projectId, userRef, { ...filter, q });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <LogFilterBar filter={filter} onChange={setFilter} />
        <Button onClick={reload} disabled={loading}>
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} /> Refresh
        </Button>
      </div>

      {error && !logs ? (
        <ErrorState error={error} title="Unable to load saved logs" description="The logs of this user could not be loaded." onRetry={reload} />
      ) : !logs ? (
        <Skeleton className="h-64 w-full" />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={<ScrollText className="h-5 w-5" />}
          title="No saved logs"
          description="Nothing matches, or this user has not opened the app in the last 7 days. Older lines are deleted automatically."
        />
      ) : (
        <ul className={cn("divide-y divide-line/60 rounded-lg border border-line bg-white transition-opacity", loading && "opacity-50")}>
          {logs.map((log) => (
            <UserLogRow key={log.id} log={log} showDate />
          ))}
        </ul>
      )}

      {error && logs && <p role="alert" className="text-sm text-red-600">Could not load logs: {error.message}</p>}
      {hasOlder && (
        <div className="flex justify-center">
          <Button onClick={loadOlder} disabled={loading}>{loading ? "Loading..." : "Load older"}</Button>
        </div>
      )}
    </div>
  );
}
