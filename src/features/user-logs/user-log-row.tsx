"use client";
import { useState } from "react";
import Link from "next/link";
import { useUserScope } from "@/hooks/use-user-scope";
import { cn } from "@/lib/utils/cn";
import { formatDate, formatDateTimeSeconds, formatTimeMs } from "@/lib/utils/format";
import type { UserLog, UserLogLevel } from "@/types";

const LEVEL_STYLE: Record<UserLogLevel, string> = {
  debug: "text-ink-faint",
  info: "text-ink",
  warning: "text-amber-700",
  error: "text-red-600",
};

/** One log line, used by both the Realtime and the Saved tab. Long lines are cut; click to see all of it. */
export function UserLogRow({ log, showDate }: { log: UserLog; showDate: boolean }) {
  const [open, setOpen] = useState(false);
  const { basePath } = useUserScope();

  return (
    <li className="flex items-start gap-3 px-4 py-1.5 hover:bg-canvas/60">
      <time dateTime={log.loggedAt} title={formatDateTimeSeconds(log.loggedAt)} className="shrink-0 pt-0.5 font-mono text-xs tabular-nums text-ink-faint">
        {showDate && `${formatDate(log.loggedAt)} `}
        {formatTimeMs(log.loggedAt)}
      </time>
      <span className="w-24 shrink-0 pt-0.5 text-[11px] font-medium text-ink-soft">{log.type}</span>
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="min-w-0 flex-1 text-left">
        <span className={cn("whitespace-pre-wrap break-words font-mono text-[13px]", LEVEL_STYLE[log.level], !open && "line-clamp-3")}>
          {log.message}
        </span>
        {open && (
          <span className="mt-1 block text-[11px] text-ink-faint">
            {[log.level, log.screen && `screen ${log.screen}`, `session ${log.sessionId}`].filter(Boolean).join(" · ")}
          </span>
        )}
      </button>
      {log.type === "api" && log.refId && (
        <Link href={`${basePath}/logs/${encodeURIComponent(log.refId)}`} className="shrink-0 pt-0.5 text-xs text-brand hover:underline">
          Open request
        </Link>
      )}
    </li>
  );
}
