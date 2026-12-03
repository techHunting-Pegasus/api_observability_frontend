"use client";
import { useMemo } from "react";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils/cn";
import { formatCount, formatDuration } from "@/lib/utils/format";
import { searchTextFor, SLOW_REQUEST_MS } from "@/lib/utils/logs-health";
import type { EndpointStats } from "@/types";
import { MethodLabel } from "../status-badge";

export type EndpointSortKey = "errors" | "p95";

const VISIBLE_ROWS = 8;

function sortEndpoints(endpoints: EndpointStats[], key: EndpointSortKey): EndpointStats[] {
  const copy = [...endpoints];
  if (key === "p95") return copy.sort((a, b) => b.p95Ms - a.p95Ms || b.requests - a.requests);
  return copy.sort((a, b) => b.errors - a.errors || b.requests - a.requests);
}

/** The endpoint sort toggle, shown in the card header. */
export function EndpointSortToggle({ value, onChange }: { value: EndpointSortKey; onChange: (value: EndpointSortKey) => void }) {
  return (
    <Segmented
      label="Sort endpoints by"
      value={value}
      onChange={onChange}
      options={[
        { value: "errors", label: "Most errors" },
        { value: "p95", label: "Slowest" },
      ]}
    />
  );
}

/**
 * Endpoints grouped by method + path (IDs shown as :id), so the one route
 * that fails or is slow is easy to spot. Clicking a row searches the logs for it.
 */
export function TopEndpoints({ endpoints, sortKey, onSelect }: { endpoints: EndpointStats[]; sortKey: EndpointSortKey; onSelect: (path: string) => void }) {
  const rows = useMemo(() => sortEndpoints(endpoints, sortKey).slice(0, VISIBLE_ROWS), [endpoints, sortKey]);

  if (rows.length === 0) {
    return <p className="px-4 py-10 text-center text-sm text-ink-faint">No requests in this period.</p>;
  }

  return (
    <ul className="divide-y divide-line">
      {rows.map((endpoint) => (
        <li key={`${endpoint.method} ${endpoint.path}`}>
          <button
            type="button"
            onClick={() => onSelect(searchTextFor(endpoint.path))}
            title="Show these requests in the log list"
            className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-canvas/70"
          >
            <span className="w-12 shrink-0">
              <MethodLabel method={endpoint.method} />
            </span>
            <span className="min-w-0 flex-1 truncate font-mono text-xs" title={endpoint.path}>
              {endpoint.path}
            </span>
            <span className="w-16 shrink-0 text-right text-xs tabular-nums text-ink-soft">{formatCount(endpoint.requests)} req</span>
            <span className={cn("w-14 shrink-0 text-right text-xs tabular-nums", endpoint.errors > 0 ? "font-medium text-red-600" : "text-ink-faint")}>
              {formatCount(endpoint.errors)} err
            </span>
            <span className={cn("w-14 shrink-0 text-right text-xs tabular-nums", endpoint.p95Ms >= SLOW_REQUEST_MS ? "text-amber-700" : "text-ink-soft")}>
              {formatDuration(endpoint.p95Ms)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

