"use client";
import { useState, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { useAsync } from "@/hooks/use-async";
import { formatBytes } from "@/lib/utils/crash-frames";
import { formatDateTime } from "@/lib/utils/format";
import type { SymbolFilePage } from "@/types";

const PAGE_SIZE = 10;

interface SymbolFile {
  id: string;
  sizeBytes: number;
  uploadedAt: string;
}

/** Paged list of uploaded files that make crashes readable: dSYMs (iOS) or mapping files (Android). */
export function SymbolFileList<File extends SymbolFile>({
  projectId,
  title,
  subtitle,
  emptyText,
  load,
  renderName,
}: {
  projectId: string;
  title: string;
  subtitle: string;
  emptyText: string;
  load: (projectId: string, page: { page: number; limit: number }, signal?: AbortSignal) => Promise<SymbolFilePage<File>>;
  renderName: (file: File) => ReactNode;
}) {
  const [page, setPage] = useState(1);
  const files = useAsync((signal) => load(projectId, { page, limit: PAGE_SIZE }, signal), [projectId, page]);
  const lastPage = files.data ? Math.max(1, Math.ceil(files.data.total / PAGE_SIZE)) : 1;

  return (
    <Card title={title} subtitle={subtitle} bodyClassName="p-0">
      {files.error && !files.data ? (
        <div className="p-4">
          <ErrorState compact error={files.error} title="Unable to load the files" description="The list could not be loaded." onRetry={files.reload} />
        </div>
      ) : !files.data ? (
        <div className="p-4">
          <Skeleton className="h-16 w-full" />
        </div>
      ) : files.data.items.length === 0 ? (
        <p className="p-4 text-sm text-ink-soft">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-line text-sm">
          {files.data.items.map((file) => (
            <li key={file.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <span className="min-w-0">{renderName(file)}</span>
              <span className="text-xs text-ink-soft">
                {formatBytes(file.sizeBytes)} · {formatDateTime(file.uploadedAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {files.data && files.data.total > PAGE_SIZE && (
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
