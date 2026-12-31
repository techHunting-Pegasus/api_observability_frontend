"use client";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { Segmented } from "@/components/ui/segmented";
import { useAsync } from "@/hooks/use-async";
import { useUserScope } from "@/hooks/use-user-scope";
import { getLogsSummary } from "@/lib/api/logs";
import { RANGE_LABELS, SUMMARY_RANGES } from "@/lib/utils/logs-health";
import type { SummaryRange } from "@/types";
import { HealthStrip, HealthStripSkeleton } from "./health-strip";
import { RequestsChart, RequestsChartLegend } from "./requests-chart";
import { EndpointSortToggle, TopEndpoints, type EndpointSortKey } from "./top-endpoints";

interface Props {
  projectId: string;
  range: SummaryRange;
  onRangeChange: (range: SummaryRange) => void;
  /** Changes when the page's Refresh button is pressed. */
  refreshKey: number;
  /** Called with search text when an endpoint row is clicked. */
  onSearch: (text: string) => void;
}

/**
 * The "is my app's API healthy?" overview at the top of a project:
 * headline numbers, requests over time and the endpoints to look at first.
 * One summary request feeds all three, and a failure here never blocks the log list.
 */
export function HealthSection({ projectId, range, onRangeChange, refreshKey, onSearch }: Props) {
  const { userRef } = useUserScope();
  const summary = useAsync((signal) => getLogsSummary(projectId, userRef, range, signal), [projectId, userRef, range, refreshKey]);
  const [sortKey, setSortKey] = useState<EndpointSortKey>("errors");
  const data = summary.data;

  return (
    <section aria-labelledby="api-health-title" className="mb-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="api-health-title" className="text-sm font-semibold">
            API health
          </h2>
          <p className="text-xs text-ink-faint">{RANGE_LABELS[range]}, compared with the period before</p>
        </div>
        <Segmented
          label="Time range"
          value={range}
          onChange={onRangeChange}
          options={SUMMARY_RANGES.map((value) => ({ value, label: value }))}
        />
      </div>

      {summary.error && !data ? (
        <ErrorState compact error={summary.error} title="Unable to load API health" description="The log list below still works." onRetry={summary.reload} />
      ) : !data ? (
        <>
          <HealthStripSkeleton />
          <Skeleton className="h-[236px] w-full rounded-lg" />
        </>
      ) : (
        <>
          {summary.error && (
            <p role="alert" className="text-xs text-red-600">
              Could not refresh these numbers, showing the last loaded ones. {summary.error.message}{" "}
              <button type="button" onClick={summary.reload} className="font-medium underline">
                Retry
              </button>
            </p>
          )}
          <HealthStrip totals={data.totals} previous={data.previous} dim={summary.loading} />
          {data.truncated && (
            <p className="text-xs text-amber-700">This period has more requests than one summary reads, so the numbers cover only the newest ones.</p>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="min-w-0" title="Requests over time" actions={<RequestsChartLegend />}>
              {data.totals.requests === 0 ? (
                <p className="py-16 text-center text-sm text-ink-faint">No requests in this period. Run your app with the SDK to see traffic here.</p>
              ) : (
                <RequestsChart buckets={data.timeline} range={range} />
              )}
            </Card>
            <Card
              className="min-w-0"
              title="Endpoints to check"
              subtitle="Click one to filter the logs"
              actions={<EndpointSortToggle value={sortKey} onChange={setSortKey} />}
              bodyClassName="p-0"
            >
              <TopEndpoints endpoints={data.topEndpoints} sortKey={sortKey} onSelect={onSearch} />
            </Card>
          </div>
        </>
      )}
    </section>
  );
}
