import type { MetricStats, PerformanceSummary } from "@/types";

/** One bar of the Performance chart. `stats` is null when no sample fell in that hour/day. */
export interface SeriesPoint {
  time: number;
  stats: MetricStats | null;
}

const STEP_MS = { hour: 60 * 60 * 1000, day: 24 * 60 * 60 * 1000 } as const;

/**
 * The server only returns buckets that have samples. This adds the empty
 * ones so the chart's time axis is even (a quiet night shows as a gap,
 * not as two days squeezed together). Buckets are UTC, like Postgres date_trunc.
 */
export function fillSeries(summary: Pick<PerformanceSummary, "from" | "to" | "bucket" | "series">): SeriesPoint[] {
  const step = STEP_MS[summary.bucket];
  const byTime = new Map(summary.series.map((point) => [new Date(point.bucket).getTime(), point]));
  const start = Math.floor(new Date(summary.from).getTime() / step) * step;
  const end = new Date(summary.to).getTime();

  const points: SeriesPoint[] = [];
  for (let time = start; time < end; time += step) {
    const point = byTime.get(time);
    points.push({ time, stats: point ? { avg: point.avg, p95: point.p95, max: point.max, samples: point.samples } : null });
  }
  return points;
}
