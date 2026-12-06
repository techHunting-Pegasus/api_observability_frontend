import type { PlayerMetrics } from "@/types/player";

/** The fields of Shaka's `getStats()` we show. */
export interface StatsSnapshot {
  streamBandwidth: number;
  estimatedBandwidth: number;
  width: number;
  height: number;
  droppedFrames: number;
  bufferingTime: number;
}

/** Counters the engine keeps itself, because Shaka doesn't report them directly. */
export interface MetricCounters {
  startupMs: number | null;
  rebufferCount: number;
  variantSwitches: number;
}

function kbps(bitsPerSecond: number): number | null {
  return Number.isFinite(bitsPerSecond) && bitsPerSecond > 0 ? Math.round(bitsPerSecond / 1000) : null;
}

/** Combines Shaka stats (NaN when unknown) and our counters into the numbers shown on screen. */
export function toMetrics(stats: StatsSnapshot | null, counters: MetricCounters): PlayerMetrics {
  const hasSize = stats && stats.width > 0 && stats.height > 0;
  return {
    startupMs: counters.startupMs,
    rebufferCount: counters.rebufferCount,
    rebufferSeconds: stats && Number.isFinite(stats.bufferingTime) ? stats.bufferingTime : 0,
    bitrateKbps: stats ? kbps(stats.streamBandwidth) : null,
    resolution: hasSize ? `${stats.width}×${stats.height}` : null,
    estimatedBandwidthKbps: stats ? kbps(stats.estimatedBandwidth) : null,
    droppedFrames: stats && Number.isFinite(stats.droppedFrames) ? stats.droppedFrames : 0,
    variantSwitches: counters.variantSwitches,
  };
}

export const EMPTY_METRICS: PlayerMetrics = toMetrics(null, { startupMs: null, rebufferCount: 0, variantSwitches: 0 });
