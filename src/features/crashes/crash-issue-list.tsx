"use client";
import { useState } from "react";
import Link from "next/link";
import { Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Segmented } from "@/components/ui/segmented";
import { useAsync } from "@/hooks/use-async";
import { useUserScope } from "@/hooks/use-user-scope";
import { getCrashIssues } from "@/lib/api/crashes";
import { cn } from "@/lib/utils/cn";
import { formatCount, formatDateTime, relativeTime } from "@/lib/utils/format";
import type { CrashIssue, CrashIssueStatus } from "@/types";

const PAGE_SIZE = 25;

/** Paged list of this user's crash issues with an open/resolved filter. */
export function CrashIssueList({ projectId }: { projectId: string }) {
  const { userRef } = useUserScope();
  const [status, setStatus] = useState<CrashIssueStatus>("open");
  const [page, setPage] = useState(1);
  const issues = useAsync(
    (signal) => getCrashIssues(projectId, { ...userRef, status, page, limit: PAGE_SIZE }, signal),
    [projectId, userRef, status, page],
  );

  const changeStatus = (next: CrashIssueStatus) => {
    setStatus(next);
    setPage(1);
  };
  const lastPage = issues.data ? Math.max(1, Math.ceil(issues.data.total / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-4">
      <Segmented
        label="Issue status"
        value={status}
        onChange={changeStatus}
        options={[
          { value: "open", label: "Open" },
          { value: "resolved", label: "Resolved" },
        ]}
      />

      {issues.error && !issues.data ? (
        <ErrorState error={issues.error} title="Unable to load crashes" description="The crash list could not be loaded." onRetry={issues.reload} />
      ) : !issues.data ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : issues.data.items.length === 0 ? (
        <EmptyState
          icon={<Flame className="h-5 w-5" />}
          title={status === "open" ? "No open crashes" : "No resolved crashes"}
          description="Crashes from apps using the SDK appear here after the app is opened again. See Docs → Crashlytics to make stacks readable."
        />
      ) : (
        <IssueTable issues={issues.data.items} dimmed={issues.loading} />
      )}

      {issues.data && issues.data.total > PAGE_SIZE && (
        <div className="flex items-center justify-end gap-2 text-sm text-ink-soft">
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
    </div>
  );
}

function IssueTable({ issues, dimmed }: { issues: CrashIssue[]; dimmed: boolean }) {
  const { basePath } = useUserScope();
  return (
    <div className={cn("overflow-x-auto rounded-lg border border-line bg-white transition-opacity", dimmed && "opacity-50")}>
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="border-b border-line bg-canvas/60 text-xs text-ink-soft">
          <tr>
            <th className="px-4 py-2.5 font-medium">Issue</th>
            <th className="px-3 py-2.5 text-right font-medium">Crashes</th>
            <th className="px-3 py-2.5 text-right font-medium">All users</th>
            <th className="px-3 py-2.5 font-medium">Last version</th>
            <th className="px-4 py-2.5 font-medium">Last seen</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {issues.map((issue) => (
            <tr key={issue.id} className="hover:bg-canvas/60">
              <td className="max-w-md px-4 py-3">
                <Link href={`${basePath}/crashes/${issue.id}`} className="block min-w-0">
                  <span className="block truncate font-medium text-ink hover:underline">{issue.title}</span>
                  {issue.subtitle && <span className="block truncate text-xs text-ink-soft">{issue.subtitle}</span>}
                </Link>
              </td>
              <td className="px-3 py-3 text-right tabular-nums">{formatCount(issue.eventCount)}</td>
              <td className="px-3 py-3 text-right tabular-nums">{formatCount(issue.affectedUsers)}</td>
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
