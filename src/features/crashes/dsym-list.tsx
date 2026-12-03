"use client";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { useAsync } from "@/hooks/use-async";
import { getDsyms } from "@/lib/api/crashes";
import { formatBytes } from "@/lib/utils/crash-frames";
import { formatDateTime } from "@/lib/utils/format";

const PAGE_SIZE = 10;

/** Uploaded dSYMs, so a developer can check that a build's symbols arrived. */
export function DsymList({ projectId }: { projectId: string }) {
  const [page, setPage] = useState(1);
  const dsyms = useAsync((signal) => getDsyms(projectId, { page, limit: PAGE_SIZE }, signal), [projectId, page]);
  const lastPage = dsyms.data ? Math.max(1, Math.ceil(dsyms.data.total / PAGE_SIZE)) : 1;

  return (
    <Card
      title="Debug symbols (dSYM)"
      subtitle="Uploaded automatically by the Xcode build phase (scripts/run-dsym-upload). Crash stacks are readable only for builds listed here."
      bodyClassName="p-0"
    >
      {dsyms.error && !dsyms.data ? (
        <div className="p-4">
          <ErrorState compact error={dsyms.error} title="Unable to load dSYMs" description="The dSYM list could not be loaded." onRetry={dsyms.reload} />
        </div>
      ) : !dsyms.data ? (
        <div className="p-4">
          <Skeleton className="h-16 w-full" />
        </div>
      ) : dsyms.data.items.length === 0 ? (
        <p className="p-4 text-sm text-ink-soft">No dSYMs uploaded yet. See the SDK README, section &quot;Readable crash stacks&quot;.</p>
      ) : (
        <ul className="divide-y divide-line text-sm">
          {dsyms.data.items.map((dsym) => (
            <li key={dsym.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <span className="min-w-0">
                <span className="font-medium">{dsym.binaryName}</span>
                <span className="ml-2 font-mono text-xs text-ink-soft">{dsym.uuid}</span>
                <span className="ml-2 text-xs text-ink-faint">{dsym.arch}</span>
              </span>
              <span className="text-xs text-ink-soft">
                {formatBytes(dsym.sizeBytes)} · {formatDateTime(dsym.uploadedAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {dsyms.data && dsyms.data.total > PAGE_SIZE && (
        <div className="flex justify-end gap-2 border-t border-line px-4 py-2">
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
