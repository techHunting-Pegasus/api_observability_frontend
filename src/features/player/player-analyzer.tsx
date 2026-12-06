"use client";
import { useRef, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CapabilityPanel } from "./capability-panel";
import { PlayerConsole } from "./player-console";
import { PlayerMetricsStrip } from "./player-metrics";
import { StreamForm } from "./stream-form";
import { usePlayerAnalyzer } from "./use-player-analyzer";

/**
 * Player Analyzer page: stream form, video frame, live metrics, browser support
 * and the console. Everything runs in this browser; nothing is sent to the backend.
 */
export function PlayerAnalyzer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const analyzer = usePlayerAnalyzer(videoRef);
  const [showSupport, setShowSupport] = useState(false);
  const browser = analyzer.capabilities?.browser;

  return (
    <div className="space-y-4">
      {analyzer.setupError && (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {analyzer.setupError}
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Card title="Stream">
          <StreamForm ready={analyzer.ready} playing={analyzer.activeInput !== null} onPlay={analyzer.play} onStop={analyzer.stop} />
        </Card>
        <div className="space-y-3">
          <div className="overflow-hidden rounded-lg border border-line bg-black">
            <video ref={videoRef} controls playsInline muted className="aspect-video w-full bg-black" aria-label="Stream preview" />
          </div>
          <PlayerMetricsStrip metrics={analyzer.metrics} />
        </div>
      </div>

      {analyzer.capabilities && (
        <Card
          title={
            <button type="button" className="flex items-center gap-1.5" onClick={() => setShowSupport((open) => !open)} aria-expanded={showSupport}>
              {showSupport ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              This browser: {browser?.name} {browser?.version} ({browser?.engine}, {browser?.os})
            </button>
          }
          subtitle="What this browser can play. Open the same stream in Chrome and Safari and compare."
          bodyClassName={showSupport ? "p-4" : "hidden"}
        >
          <CapabilityPanel caps={analyzer.capabilities} />
        </Card>
      )}

      <PlayerConsole store={analyzer.store} capabilities={analyzer.capabilities} input={analyzer.activeInput} />
    </div>
  );
}
