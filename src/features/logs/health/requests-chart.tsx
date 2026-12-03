"use client";
import { useMemo, useState } from "react";
import { niceMax } from "@/features/analytics/timeline-chart";
import { useElementWidth } from "@/hooks/use-element-width";
import { formatCount } from "@/lib/utils/format";
import type { LogsTimelineBucket, SummaryRange } from "@/types";

const HEIGHT = 180;
const MARGIN = { top: 8, right: 8, bottom: 24, left: 40 };
const TICKS = 3;

function axisLabel(iso: string, range: SummaryRange): string {
  const date = new Date(iso);
  if (range === "7d") return date.toLocaleDateString("en-US", { weekday: "short", day: "numeric" });
  return date.toLocaleTimeString("en-US", { hour: "numeric", minute: range === "1h" ? "2-digit" : undefined });
}

function tooltipLabel(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/**
 * Stacked bars per time bucket: successful requests in the brand colour,
 * failed ones in red on top, so error spikes stand out at a glance.
 */
export function RequestsChart({ buckets, range }: { buckets: LogsTimelineBucket[]; range: SummaryRange }) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const { max, total, errors } = useMemo(() => {
    const totals = buckets.map((b) => b.ok + b.errors);
    return {
      max: niceMax(Math.max(0, ...totals)),
      total: totals.reduce((sum, n) => sum + n, 0),
      errors: buckets.reduce((sum, b) => sum + b.errors, 0),
    };
  }, [buckets]);

  const innerW = Math.max(0, width - MARGIN.left - MARGIN.right);
  const innerH = HEIGHT - MARGIN.top - MARGIN.bottom;
  const band = buckets.length ? innerW / buckets.length : 0;
  const barW = Math.max(1, Math.min(band * 0.7, 28));
  const labelEvery = Math.max(1, Math.ceil(buckets.length / Math.max(1, Math.floor(innerW / 64))));
  const y = (value: number) => MARGIN.top + innerH - (value / max) * innerH;
  const hovered = hover !== null ? buckets[hover] : null;
  const tipLeft = hover !== null ? Math.min(Math.max(MARGIN.left + (hover + 0.5) * band, 80), Math.max(80, width - 80)) : 0;

  return (
    <div ref={ref} className="relative" style={{ height: HEIGHT }}>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`Requests over time: ${formatCount(total)} requests, ${formatCount(errors)} failed.`}
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const x = e.clientX - e.currentTarget.getBoundingClientRect().left - MARGIN.left;
            const index = band ? Math.floor(x / band) : -1;
            setHover(index >= 0 && index < buckets.length ? index : null);
          }}
        >
          {Array.from({ length: TICKS + 1 }, (_, i) => {
            const value = (max / TICKS) * i;
            return (
              <g key={i}>
                <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(value)} y2={y(value)} className="stroke-line" />
                <text x={MARGIN.left - 8} y={y(value) + 4} textAnchor="end" className="fill-ink-faint text-[11px] tabular-nums">
                  {formatCount(Math.round(value))}
                </text>
              </g>
            );
          })}

          {buckets.map((bucket, i) => {
            const x = MARGIN.left + i * band + (band - barW) / 2;
            const okTop = y(bucket.ok);
            const allTop = y(bucket.ok + bucket.errors);
            return (
              <g key={bucket.bucket}>
                {hover === i && <rect x={MARGIN.left + i * band} y={MARGIN.top} width={band} height={innerH} className="fill-canvas" />}
                {bucket.ok > 0 && <rect x={x} y={okTop} width={barW} height={MARGIN.top + innerH - okTop} className="fill-brand" />}
                {bucket.errors > 0 && <rect x={x} y={allTop} width={barW} height={okTop - allTop} className="fill-red-500" />}
                {i % labelEvery === 0 && (
                  <text x={MARGIN.left + (i + 0.5) * band} y={HEIGHT - 6} textAnchor="middle" className="fill-ink-faint text-[11px]">
                    {axisLabel(bucket.bucket, range)}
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
          <p className="text-ink-soft">{tooltipLabel(hovered.bucket)}</p>
          <p className="font-semibold tabular-nums">{formatCount(hovered.ok + hovered.errors)} requests</p>
          {hovered.errors > 0 && <p className="tabular-nums text-red-600">{formatCount(hovered.errors)} failed</p>}
        </div>
      )}
    </div>
  );
}

/** Small colour key shown in the card header. */
export function RequestsChartLegend() {
  return (
    <div className="flex items-center gap-3 text-xs text-ink-soft">
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-sm bg-brand" aria-hidden /> Successful
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-sm bg-red-500" aria-hidden /> Failed
      </span>
    </div>
  );
}
