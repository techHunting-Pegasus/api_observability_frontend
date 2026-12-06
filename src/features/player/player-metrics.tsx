import type { PlayerMetrics } from "@/types/player";

function Tile({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded-md border border-line bg-white px-3 py-2">
      <p className="text-[11px] font-medium uppercase tracking-wide text-ink-faint">{label}</p>
      <p className={warn ? "text-sm font-semibold text-amber-700" : "text-sm font-semibold"}>{value}</p>
    </div>
  );
}

/** Live playback numbers, refreshed once a second. "–" means not known yet. */
export function PlayerMetricsStrip({ metrics }: { metrics: PlayerMetrics }) {
  const dash = "–";
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Playback metrics">
      <Tile label="Startup" value={metrics.startupMs === null ? dash : `${metrics.startupMs.toLocaleString("en-US")} ms`} />
      <Tile label="Rebuffers" value={metrics.rebufferCount > 0 ? `${metrics.rebufferCount} · ${metrics.rebufferSeconds.toFixed(1)} s` : "0"} warn={metrics.rebufferCount > 0} />
      <Tile label="Bitrate" value={metrics.bitrateKbps === null ? dash : `${metrics.bitrateKbps.toLocaleString("en-US")} kbps`} />
      <Tile label="Resolution" value={metrics.resolution ?? dash} />
      <Tile label="Bandwidth est." value={metrics.estimatedBandwidthKbps === null ? dash : `${metrics.estimatedBandwidthKbps.toLocaleString("en-US")} kbps`} />
      <Tile label="Quality switches" value={String(metrics.variantSwitches)} />
      <Tile label="Dropped frames" value={String(metrics.droppedFrames)} warn={metrics.droppedFrames > 0} />
    </div>
  );
}
