"use client";
import Link from "next/link";
import { Activity, LogIn } from "lucide-react";
import { PageHeader } from "@/components/ui/feedback";
import { PlayerAnalyzer } from "@/features/player/player-analyzer";

/**
 * Public Player Analyzer: same tool as /player inside the dashboard, but no login needed.
 * Safe to expose because it is browser-only: it never calls our backend and
 * logs/presets stay in the visitor's own browser.
 */
export default function PublicPlayerAnalyzerPage() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-white px-4 sm:px-8">
        <Link href="/login" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand text-white">
            <Activity className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold tracking-tight">API Observability</span>
        </Link>
        <Link href="/login" className="inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-white px-3.5 text-sm font-medium text-ink hover:bg-canvas">
          <LogIn className="h-4 w-4" /> Sign in
        </Link>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader
          title="Player Analyzer"
          subtitle="Play an HLS, DASH or MP4 stream (clear or DRM) and see every player, network and DRM event. Logs stay in this browser and are never uploaded."
        />
        <PlayerAnalyzer />
      </main>
    </div>
  );
}
