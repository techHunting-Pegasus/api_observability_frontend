"use client";
import { CheckCircle2, Loader2 } from "lucide-react";
import { usePolling } from "@/hooks/use-polling";
import { formatDateTime } from "@/lib/utils/format";
import type { ProjectApp } from "@/types";

const CHECK_EVERY_MS = 4000;

/** "Waiting for first data" until the app sends something, then "Connected". Keeps asking the server while it waits. */
export function ConnectionStatus({ app, onCheck }: { app: ProjectApp; onCheck: () => Promise<void> }) {
  usePolling(onCheck, CHECK_EVERY_MS, app.lastDataAt === null);

  if (app.lastDataAt === null) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Waiting for first data
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
      <CheckCircle2 className="h-3.5 w-3.5" /> Connected
      <span className="font-normal text-ink-faint">last data {formatDateTime(app.lastDataAt)}</span>
    </span>
  );
}
