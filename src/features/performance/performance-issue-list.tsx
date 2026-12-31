"use client";
import { useState } from "react";
import Link from "next/link";
import { Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Segmented } from "@/components/ui/segmented";
import { useAsync } from "@/hooks/use-async";
import { useUserScope } from "@/hooks/use-user-scope";
import { getPerformanceIssues } from "@/lib/api/performance";
import { cn } from "@/lib/utils/cn";
import { formatCount, formatDateTime, relativeTime } from "@/lib/utils/format";
import {
  emptyIssuesTitle,
  fileAndLine,
  formatKindValue,
  issueListHeading,
  kindLabel,
  needsProfilingHint,
  shortClassName,
} from "@/lib/utils/performance-format";
import { Callout } from "@/features/setup-guide/guide-blocks";
import type { PerformanceIssue, PerformanceIssueStatus, PerformanceTab } from "@/types";

const PAGE_SIZE = 25;

// Every empty state says what will appear AND that nothing has to be done for it.
const AUTOMATIC = "They are detected automatically in the background.";
const EMPTY_TEXT: Record<PerformanceTab, string> = {
  memory: `${AUTOMATIC} Memory spikes, memory warnings and (in profiling builds) the lines holding the most memory appear here.`,
  cpu: `${AUTOMATIC} Functions that kept the CPU busy and main-thread hangs appear here, with file and line.`,
  battery: `${AUTOMATIC} Screens that drain the battery fast appear here.`,
  leaks: `${AUTOMATIC} Screens (view controllers, Activities) still alive after they were closed appear here, with the class, its file and where it was created.`,
};

/** Paged issues of one Performance tab, with class and file:line columns. */
export function PerformanceIssueList({ projectId, tab }: { projectId: string; tab: PerformanceTab }) {
  const { userRef } = useUserScope();
  const [status, setStatus] = useState<PerformanceIssueStatus>("open");
  const [page, setPage] = useState(1);
  const issues = useAsync(
    (signal) => getPerformanceIssues(projectId, { ...userRef, tab, status, page, limit: PAGE_SIZE }, signal),
    [projectId, userRef, tab, status, page],
  );
  const lastPage = issues.data ? Math.max(1, Math.ceil(issues.data.total / PAGE_SIZE)) : 1;
  const changeStatus = (next: PerformanceIssueStatus) => {
    setStatus(next);
    setPage(1);
  };

  return (
    <Card
      title={issueListHeading(tab)}
      subtitle="Each row is a problem with the class, file and line. Click one for the full stack."
      actions={
        <Segmented
          label="Issue status"
          value={status}
          onChange={changeStatus}
          options={[
            { value: "open", label: "Open" },
            { value: "resolved", label: "Resolved" },
          ]}
        />
      }
      bodyClassName="p-0"
    >
      {issues.data && userRef?.platform !== "android" && needsProfilingHint(tab, issues.data.items) && <ProfilingHint />}
      {issues.error && !issues.data ? (
        <div className="p-4">
          <ErrorState error={issues.error} title="Unable to load issues" description="The issue list could not be loaded." onRetry={issues.reload} />
        </div>
      ) : !issues.data ? (
        <div className="space-y-2 p-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : issues.data.items.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<Gauge className="h-5 w-5" />}
            title={status === "open" ? emptyIssuesTitle(tab) : "No resolved issues"}
            description={EMPTY_TEXT[tab]}
          />
        </div>
      ) : (
        <IssueTable issues={issues.data.items} tab={tab} dimmed={issues.loading} />
      )}

      {issues.data && issues.data.total > PAGE_SIZE && (
        <div className="flex items-center justify-end gap-2 border-t border-line px-4 py-3 text-sm text-ink-soft">
          <span>
            Page {page} of {lastPage}
          </span>
          <Button size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <Button size="sm" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </Card>
  );
}

/** Memory tab only, until a memory_hotspot exists: how to get exact allocation lines. */
function ProfilingHint() {
  return (
    <div className="border-b border-line p-4">
      <Callout>
        Exact allocation lines (which file:line used the memory) need <b>performanceProfiling: true</b> in
        APIAnalyticsConfiguration. Turn it on only in Debug or TestFlight builds.{" "}
        <Link href="/docs?tab=performance" className="font-medium underline">
          See Docs → Performance
        </Link>
      </Callout>
    </div>
  );
}

function IssueTable({ issues, tab, dimmed }: { issues: PerformanceIssue[]; tab: PerformanceTab; dimmed: boolean }) {
  const { basePath } = useUserScope();
  const isLeaks = tab === "leaks";
  return (
    <div className={cn("overflow-x-auto transition-opacity", dimmed && "opacity-50")}>
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead className="border-b border-line bg-canvas/60 text-xs text-ink-soft">
          <tr>
            <th className="px-4 py-2.5 font-medium">{isLeaks ? "Class" : "Issue"}</th>
            <th className="px-3 py-2.5 font-medium">{isLeaks ? "Defined in" : "File : line"}</th>
            <th className="px-3 py-2.5 text-right font-medium">Times</th>
            {!isLeaks && <th className="px-3 py-2.5 text-right font-medium">Peak</th>}
            <th className="px-3 py-2.5 font-medium">Last version</th>
            <th className="px-4 py-2.5 font-medium">Last seen</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {issues.map((issue) => (
            <tr key={issue.id} className="hover:bg-canvas/60">
              <td className="max-w-md px-4 py-3">
                <Link href={`${basePath}/performance/${issue.id}`} className="block min-w-0">
                  <span className="block truncate font-medium text-ink hover:underline">
                    {isLeaks ? shortClassName(issue.className) : issue.title}
                  </span>
                  <span className="block truncate text-xs text-ink-soft">
                    {isLeaks ? issue.subtitle ?? issue.className : `${kindLabel(issue.kind)}${issue.screen ? ` · ${issue.screen}` : ""}`}
                  </span>
                </Link>
              </td>
              <td className="px-3 py-3 font-mono text-xs text-brand">{fileAndLine(issue.file, issue.line) ?? <span className="text-ink-faint">not known yet</span>}</td>
              <td className="px-3 py-3 text-right tabular-nums">{formatCount(issue.eventCount)}</td>
              {!isLeaks && <td className="px-3 py-3 text-right tabular-nums">{formatKindValue(issue.kind, issue.peakValue)}</td>}
              <td className="px-3 py-3 text-ink-soft">{issue.lastAppVersion ?? "—"}</td>
              <td className="px-4 py-3 text-ink-soft" title={formatDateTime(issue.lastSeenAt)}>
                {relativeTime(issue.lastSeenAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
