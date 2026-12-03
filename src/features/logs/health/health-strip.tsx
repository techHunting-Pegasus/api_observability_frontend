"use client";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/feedback";
import { cn } from "@/lib/utils/cn";
import { formatCount, formatDuration } from "@/lib/utils/format";
import { formatPercent, percentChange } from "@/lib/utils/logs-health";
import type { LogsTotals } from "@/types";

interface TrendProps {
  current: number;
  previous: number;
  /** How the previous value is shown, e.g. "2.3%" or "1,204". */
  previousLabel: string;
  /** For errors and latency, going up is bad (red); for traffic it is neutral. */
  higherIsBad: boolean;
}

/** "↑ 25% from 1,204" under a tile. Colour only says good or bad, the words say the rest. */
function Trend({ current, previous, previousLabel, higherIsBad }: TrendProps) {
  const change = percentChange(current, previous);
  if (change === null) {
    return <p className="mt-1 text-xs text-ink-faint">No data in the previous period</p>;
  }

  const Icon = change > 0 ? ArrowUpRight : change < 0 ? ArrowDownRight : Minus;
  const isBad = higherIsBad ? change > 0 : false;
  const isGood = higherIsBad ? change < 0 : false;

  return (
    <p className={cn("mt-1 flex items-center gap-1 text-xs tabular-nums", isBad ? "text-red-600" : isGood ? "text-emerald-700" : "text-ink-soft")}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>
        {change === 0 ? "No change" : formatPercent(Math.abs(change))} <span className="text-ink-faint">from {previousLabel}</span>
      </span>
    </p>
  );
}

function Tile({ label, value, hint, trend, tone }: { label: string; value: string; hint: string; trend: ReactNode; tone?: "alert" }) {
  return (
    <div className="min-w-0 px-4 py-3.5">
      <p className="text-xs font-medium text-ink-soft">{label}</p>
      <p className={cn("mt-1 text-2xl font-semibold tabular-nums tracking-tight", tone === "alert" && "text-red-600")}>{value}</p>
      <p className="truncate text-[11px] text-ink-faint">{hint}</p>
      {trend}
    </div>
  );
}

const tileGrid = "grid grid-cols-2 divide-line rounded-lg border border-line bg-white lg:grid-cols-4 lg:divide-x [&>*:nth-child(-n+2)]:border-b [&>*:nth-child(-n+2)]:border-line lg:[&>*:nth-child(-n+2)]:border-b-0";

/** Four headline numbers: traffic, error rate, p95 latency and calls with no response. */
export function HealthStrip({ totals, previous, dim }: { totals: LogsTotals; previous: LogsTotals; dim: boolean }) {
  return (
    <div className={cn(tileGrid, "transition-opacity", dim && "opacity-50")}>
      <Tile
        label="Requests"
        value={formatCount(totals.requests)}
        hint="API calls captured by the SDK"
        trend={<Trend current={totals.requests} previous={previous.requests} previousLabel={formatCount(previous.requests)} higherIsBad={false} />}
      />
      <Tile
        label="Error rate"
        value={formatPercent(totals.errorRate)}
        hint={`${formatCount(totals.errors)} failed (4xx, 5xx or no response)`}
        tone={totals.errorRate >= 0.05 ? "alert" : undefined}
        trend={<Trend current={totals.errorRate} previous={previous.errorRate} previousLabel={formatPercent(previous.errorRate)} higherIsBad />}
      />
      <Tile
        label="p95 latency"
        value={formatDuration(totals.p95Ms)}
        hint={`Median ${formatDuration(totals.p50Ms)}`}
        trend={<Trend current={totals.p95Ms} previous={previous.p95Ms} previousLabel={formatDuration(previous.p95Ms)} higherIsBad />}
      />
      <Tile
        label="No response"
        value={formatCount(totals.networkFailures)}
        hint="Offline, timed out or cancelled"
        trend={<Trend current={totals.networkFailures} previous={previous.networkFailures} previousLabel={formatCount(previous.networkFailures)} higherIsBad />}
      />
    </div>
  );
}

export function HealthStripSkeleton() {
  return (
    <div className={tileGrid} aria-busy="true" aria-label="Loading API health">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="px-4 py-3.5">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-2 h-7 w-24" />
          <Skeleton className="mt-2 h-3 w-32" />
        </div>
      ))}
    </div>
  );
}
