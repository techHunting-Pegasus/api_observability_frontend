"use client";
import Link from "next/link";
import { FileCode2 } from "lucide-react";
import { Skeleton } from "@/components/ui/feedback";
import { useAsync } from "@/hooks/use-async";
import { getSourceSnippet } from "@/lib/api/source";
import { cn } from "@/lib/utils/cn";
import { needsSourceSetup, otherBuildNote, snippetRows, snippetStatusTitle } from "@/lib/utils/source-snippet";
import type { SnippetFrame, SourceIssueKind, SourceSnippet } from "@/types";

/** Which code to show: one frame (or the leaked class definition) of one report. */
export interface SnippetSelection {
  reportId: string;
  frame: SnippetFrame;
}

/**
 * Uploaded source lines around a frame, the problem line highlighted.
 * Loads them itself; a "cannot show code" answer is shown as a short note.
 */
export function CodeSnippet({ projectId, kind, selection }: { projectId: string; kind: SourceIssueKind; selection: SnippetSelection }) {
  const snippet = useAsync(
    (signal) => getSourceSnippet(projectId, { kind, reportId: selection.reportId, frame: selection.frame, context: 8 }, signal),
    [projectId, kind, selection.reportId, selection.frame],
  );
  if (snippet.loading && !snippet.data) return <Skeleton className="h-40 w-full" />;
  if (snippet.error) return <SnippetNote title="Could not load the code" message={snippet.error.message} />;
  if (!snippet.data) return null;
  return <SnippetView snippet={snippet.data} />;
}

/** Renders a loaded snippet answer (code or note). */
export function SnippetView({ snippet }: { snippet: SourceSnippet }) {
  if (snippet.status !== "ok") {
    return <SnippetNote title={snippetStatusTitle(snippet.status)} message={snippet.message} showDocsLink={needsSourceSetup(snippet.status)} />;
  }
  const warning = otherBuildNote(snippet);
  return (
    <div className="overflow-hidden rounded-md border border-line">
      <div className="flex items-center gap-2 border-b border-line bg-canvas/60 px-3 py-1.5 text-xs text-ink-soft">
        <FileCode2 className="h-3.5 w-3.5" />
        <span className="truncate font-mono">{snippet.path}</span>
        <span className="shrink-0">· line {snippet.line}</span>
      </div>
      {warning && <p className="border-b border-line bg-amber-50 px-3 py-1.5 text-xs text-amber-800">{warning}</p>}
      <pre className="overflow-x-auto bg-white py-1 font-mono text-xs leading-5">
        {snippetRows(snippet).map((row) => (
          <div key={row.number} className={cn("flex min-w-max pr-4", row.isProblem && "bg-red-50 text-red-900")}>
            <span className={cn("w-12 shrink-0 select-none pr-3 text-right text-ink-faint", row.isProblem && "font-semibold text-red-700")}>
              {row.number}
            </span>
            <code className="whitespace-pre">{row.text || " "}</code>
          </div>
        ))}
      </pre>
    </div>
  );
}

function SnippetNote({ title, message, showDocsLink = false }: { title: string; message: string; showDocsLink?: boolean }) {
  return (
    <div className="rounded-md border border-line bg-canvas/40 px-3 py-2 text-xs leading-5 text-ink-soft">
      <p className="font-medium text-ink">{title}</p>
      <p>{message}</p>
      {showDocsLink && (
        <Link href="/docs?tab=source" className="font-medium text-brand hover:underline">
          How to upload source code (Docs → Source &amp; AI)
        </Link>
      )}
    </div>
  );
}
