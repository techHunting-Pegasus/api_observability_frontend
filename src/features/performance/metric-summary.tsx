"use client";
import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { useAsync } from "@/hooks/use-async";
import { useUserScope } from "@/hooks/use-user-scope";
import { getPerformanceSummary } from "@/lib/api/performance";
import { formatCount } from "@/lib/utils/format";
import { formatMetric, rangeToDates, type PerformanceRange } from "@/lib/utils/performance-format";
import type { Platform } from "@/lib/platforms";
import { fillSeries } from "@/lib/utils/performance-series";
import type { PerformanceMetric, PerformanceSummary } from "@/types";
import { MetricChart } from "./metric-chart";

const METRIC_TITLE: Record<PerformanceMetric, string> = {
  memory: "Memory used",
  cpu: "CPU used by the app (100% = one core)",
  battery: "Battery drain while unplugged",
};

/** The system's own name for the memory number, so it can be compared with Xcode or Android Studio. */
const MEMORY_SOURCE: Record<Platform, string> = { ios: "phys_footprint", android: "PSS" };

/** Stat tiles, chart and heaviest screens for the Memory, CPU or Battery tab. */
export function MetricSummary({ projectId, metric, range }: { projectId: string; metric: PerformanceMetric; range: PerformanceRange }) {
  // The range is turned into dates once per change, so the request does not repeat on every render.
  const dates = useMemo(() => rangeToDates(range), [range]);
  const { userRef } = useUserScope();
  const summary = useAsync(
    (signal) => getPerformanceSummary(projectId, { ...userRef, metric, ...dates }, signal),
    [projectId, userRef, metric, dates],
  );

  if (summary.error && !summary.data) {
    return <ErrorState error={summary.error} title="Unable to load the chart" description="The performance summary could not be loaded." onRetry={summary.reload} />;
  }
  if (!summary.data) return <Skeleton className="h-72 w-full" />;
  if (summary.data.totals.samples === 0) {
    return (
      <EmptyState
        title="No samples in this time range"
        description="Apps using the SDK send one sample per minute while open (performance tracking on). See Docs → Performance."
      />
    );
  }

  return (
    <div className="space-y-4">
      <StatTiles summary={summary.data} />
      {metric === "memory" && (
        <p className="text-xs text-ink-faint">From per-minute samples. Short spikes are listed under Memory problems.</p>
      )}
      <Card title={metric === "memory" ? `${METRIC_TITLE.memory} (${MEMORY_SOURCE[userRef?.platform ?? "ios"]})` : METRIC_TITLE[metric]} subtitle="Bar = average per period, dark line = p95">
        <MetricChart points={fillSeries(summary.data)} bucket={summary.data.bucket} metric={metric} />
      </Card>
      <ScreenTable summary={summary.data} />
      {summary.data.battery && <BatteryConditions battery={summary.data.battery} />}
    </div>
  );
}

function StatTiles({ summary }: { summary: PerformanceSummary }) {
  const { totals, metric } = summary;
  const stats = [
    { label: "Average", value: formatMetric(totals.avg, metric) },
    { label: "p95", value: formatMetric(totals.p95, metric) },
    { label: "Highest", value: formatMetric(totals.max, metric) },
    { label: "Devices", value: formatCount(totals.devices) },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-lg border border-line bg-white px-4 py-3">
          <p className="text-xs text-ink-soft">{stat.label}</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

/** "Which screen uses the most": the answer to where memory/CPU/battery goes. */
function ScreenTable({ summary }: { summary: PerformanceSummary }) {
  return (
    <Card title="By screen" subtitle="Highest average first" bodyClassName="p-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-line bg-canvas/60 text-xs text-ink-soft">
            <tr>
              <th className="px-4 py-2.5 font-medium">Screen</th>
              <th className="px-3 py-2.5 text-right font-medium">Average</th>
              <th className="px-3 py-2.5 text-right font-medium">p95</th>
              <th className="px-3 py-2.5 text-right font-medium">Highest</th>
              <th className="px-4 py-2.5 text-right font-medium">Samples</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {summary.screens.map((row) => (
              <tr key={row.screen}>
                <td className="px-4 py-2.5 font-medium">{row.screen}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatMetric(row.avg, summary.metric)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatMetric(row.p95, summary.metric)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatMetric(row.max, summary.metric)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-ink-soft">{formatCount(row.samples)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

// Phones have no per-line battery data, so drain is explained by the device's state.
function BatteryConditions({ battery }: { battery: NonNullable<PerformanceSummary["battery"]> }) {
  const total = battery.thermal.reduce((sum, row) => sum + row.samples, 0);
  return (
    <Card title="Device conditions" subtitle="Phones do not report battery use per line of code; heat and Low Power Mode explain most drain.">
      <p className="mb-3 text-sm">
        Low Power Mode on in <b>{Math.round(battery.lowPowerShare * 100)}%</b> of samples.
      </p>
      <ul className="space-y-1 text-sm">
        {battery.thermal.map((row) => (
          <li key={row.state} className="flex justify-between">
            <span className="capitalize">{row.state}</span>
            <span className="tabular-nums text-ink-soft">{total > 0 ? Math.round((row.samples / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
