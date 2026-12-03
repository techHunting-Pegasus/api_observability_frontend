"use client";
import { useMemo, useState } from "react";
import { niceMax } from "@/features/analytics/timeline-chart";
import { useElementWidth } from "@/hooks/use-element-width";
import { cn } from "@/lib/utils/cn";
import { formatMetric } from "@/lib/utils/performance-format";
import type { SeriesPoint } from "@/lib/utils/performance-series";
import type { PerformanceMetric } from "@/types";

const HEIGHT = 220;
const MARGIN = { top: 10, right: 8, bottom: 26, left: 52 };
const TICKS = 4;

function timeLabel(time: number, bucket: "hour" | "day"): string {
  const date = new Date(time);
  if (bucket === "day") return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return date.toLocaleTimeString("en-US", { hour: "numeric" });
}

/**
 * Average per hour/day as bars, with a dark tick at the p95 (the value 95% of
 * samples stay under). Plain SVG, same style as the Analytics timeline.
 */
export function MetricChart({ points, bucket, metric }: { points: SeriesPoint[]; bucket: "hour" | "day"; metric: PerformanceMetric }) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const max = useMemo(() => niceMax(Math.max(0, ...points.map((point) => point.stats?.p95 ?? 0))), [points]);
  const innerW = Math.max(0, width - MARGIN.left - MARGIN.right);
  const innerH = HEIGHT - MARGIN.top - MARGIN.bottom;
  const band = points.length ? innerW / points.length : 0;
  const barW = Math.max(1, Math.min(band * 0.7, 30));
  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(innerW / 64))));
  const y = (value: number) => MARGIN.top + innerH - (Math.min(value, max) / max) * innerH;

  const hovered = hover !== null ? points[hover] : null;
  const tipLeft = hover !== null ? Math.min(Math.max(MARGIN.left + (hover + 0.5) * band, 90), Math.max(90, width - 90)) : 0;

  return (
    <div ref={ref} className="relative" style={{ height: HEIGHT }}>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`Average ${metric} per ${bucket}`}
          onMouseLeave={() => setHover(null)}
          onMouseMove={(event) => {
            const x = event.clientX - event.currentTarget.getBoundingClientRect().left - MARGIN.left;
            const index = band ? Math.floor(x / band) : -1;
            setHover(index >= 0 && index < points.length ? index : null);
          }}
        >
          {Array.from({ length: TICKS + 1 }, (_, i) => {
            const value = (max / TICKS) * i;
            return (
              <g key={i}>
                <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(value)} y2={y(value)} className="stroke-line" />
                <text x={MARGIN.left - 8} y={y(value) + 4} textAnchor="end" className="fill-ink-faint text-[11px] tabular-nums">
                  {formatMetric(value, metric)}
                </text>
              </g>
            );
          })}
          {points.map((point, i) => {
            const x = MARGIN.left + i * band + (band - barW) / 2;
            const avg = point.stats?.avg ?? null;
            const p95 = point.stats?.p95 ?? null;
            return (
              <g key={point.time}>
                {hover === i && <rect x={MARGIN.left + i * band} y={MARGIN.top} width={band} height={innerH} className="fill-canvas" />}
                {avg !== null && avg > 0 && (
                  <rect x={x} y={y(avg)} width={barW} height={MARGIN.top + innerH - y(avg)} rx={Math.min(2, barW / 2)} className={cn(hover === i ? "fill-brand-hover" : "fill-brand")} />
                )}
                {p95 !== null && <line x1={x} x2={x + barW} y1={y(p95)} y2={y(p95)} strokeWidth={2} className="stroke-ink" />}
                {i % labelEvery === 0 && (
                  <text x={MARGIN.left + (i + 0.5) * band} y={HEIGHT - 8} textAnchor="middle" className="fill-ink-faint text-[11px]">
                    {timeLabel(point.time, bucket)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {hovered && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-line bg-white px-2.5 py-1.5 text-xs shadow-lg"
          style={{ left: tipLeft }}
        >
          <p className="text-ink-soft">{new Date(hovered.time).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric" })}</p>
          {hovered.stats ? (
            <p className="tabular-nums">
              avg <b>{formatMetric(hovered.stats.avg, metric)}</b> · p95 <b>{formatMetric(hovered.stats.p95, metric)}</b> · max{" "}
              {formatMetric(hovered.stats.max, metric)}
            </p>
          ) : (
            <p className="text-ink-faint">No samples</p>
          )}
        </div>
      )}
    </div>
  );
}
