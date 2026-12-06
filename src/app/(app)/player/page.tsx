"use client";
import { PageHeader } from "@/components/ui/feedback";
import { PlayerAnalyzer } from "@/features/player/player-analyzer";

export default function PlayerAnalyzerPage() {
  return (
    <>
      <PageHeader
        title="Player Analyzer"
        subtitle="Play an HLS, DASH or MP4 stream (clear or DRM) and see every player, network and DRM event. Logs stay in this browser and are never uploaded."
      />
      <PlayerAnalyzer />
    </>
  );
}
