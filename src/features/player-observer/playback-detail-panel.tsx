"use client";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { Modal } from "@/components/ui/overlay";
import { useAsync } from "@/hooks/use-async";
import { useUserScope } from "@/hooks/use-user-scope";
import { getPlayerPlayback } from "@/lib/api/player-observer";
import { formatDateTime, osText } from "@/lib/utils/format";
import { endReasonLabel, formatSeconds, formatWatchTime, relatedLogLinks } from "@/lib/utils/player-observer";
import type { PlayerPlaybackDetail } from "@/types";
import { PlaybackErrorCard } from "./playback-error-card";
import { PlaybackTimeline } from "./playback-timeline";
import { StatusDot } from "./status-dot";

/**
 * Side panel for one playback: what played, the readable error, and the key events.
 * `onDelete` asks the parent to confirm and delete (the parent owns the list to refresh).
 */
export function PlaybackDetailPanel({ projectId, playbackId, onClose, onDelete }: { projectId: string; playbackId: string | null; onClose: () => void; onDelete: (playbackId: string) => void }) {
  return (
    <Modal open={playbackId !== null} onClose={onClose} title="Playback" placement="right">
      {playbackId && <PlaybackDetail projectId={projectId} playbackId={playbackId} onDelete={() => onDelete(playbackId)} />}
    </Modal>
  );
}

function PlaybackDetail({ projectId, playbackId, onDelete }: { projectId: string; playbackId: string; onDelete: () => void }) {
  const detail = useAsync((signal) => getPlayerPlayback(projectId, playbackId, signal), [projectId, playbackId]);

  if (detail.error) {
    return <ErrorState compact error={detail.error} title="Unable to load this playback" description="It may be older than 10 days, or deleted." onRetry={detail.reload} />;
  }
  if (!detail.data) return <Skeleton className="h-64 w-full" />;

  const playback = detail.data;
  return (
    <div className="space-y-5">
      <PlaybackHeader playback={playback} />
      {playback.error && <PlaybackErrorCard error={playback.error} explanation={playback.explanation} />}
      <PlaybackTimeline playback={playback} />
      <RelatedLogs playback={playback} />
      <div className="flex justify-end border-t border-line pt-4">
        <Button variant="danger" size="sm" onClick={onDelete}>
          <Trash2 className="h-3.5 w-3.5" /> Delete playback
        </Button>
      </div>
    </div>
  );
}

function PlaybackHeader({ playback }: { playback: PlayerPlaybackDetail }) {
  const facts: [string, string][] = [
    ["Content ID", playback.contentId ?? "—"],
    ["Screen", playback.screen ?? "—"],
    ["Started", formatDateTime(playback.startedAt)],
    ["Watched", formatWatchTime(playback.watchMs)],
    ["Startup time", formatSeconds(playback.startupMs)],
    ["Buffering", `${playback.bufferCount}× · ${formatSeconds(playback.bufferTotalMs)} · longest ${formatSeconds(playback.longestBufferMs)}`],
    ["How it ended", endReasonLabel(playback.endReason)],
    ["Device", [playback.deviceModel, osText(playback.platform, playback.osVersion)].filter(Boolean).join(" · ") || "—"],
    ["App · SDK", `${playback.appVersion ?? "—"} · ${playback.sdkVersion ?? "—"}`],
    ["Network", playback.networkType ?? "—"],
  ];
  return (
    <div>
      <div className="flex items-center gap-2">
        <StatusDot status={playback.status} showLabel />
      </div>
      <h3 className="mt-1 text-lg font-semibold">{playback.title ?? playback.contentId ?? "Untitled video"}</h3>
      <p className="break-all font-mono text-xs text-ink-soft">{playback.url}</p>
      <dl className="mt-3 grid grid-cols-[auto,1fr] gap-x-4 gap-y-1.5 text-sm">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-ink-faint">{label}</dt>
            <dd className="min-w-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Extra E2: jump to the Logs tab for this user's or content's API calls. */
function RelatedLogs({ playback }: { playback: PlayerPlaybackDetail }) {
  // The Logs tab is the home page of a user's dashboard.
  const { basePath } = useUserScope();
  const links = relatedLogLinks(basePath, playback);
  if (links.length === 0) return null;
  return (
    <div className="rounded-lg border border-line px-4 py-3 text-sm">
      <p className="font-medium">Related API calls</p>
      <p className="mt-0.5 text-xs text-ink-faint">Licence, token or content requests from the app. The video stream itself is not in Logs.</p>
      <div className="mt-2 flex flex-wrap gap-3">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="text-brand hover:underline">{link.label}</Link>
        ))}
      </div>
    </div>
  );
}
