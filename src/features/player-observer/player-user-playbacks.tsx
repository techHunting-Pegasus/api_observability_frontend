"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clapperboard, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Select } from "@/components/ui/form";
import { Segmented } from "@/components/ui/segmented";
import { readPlaybacksView, writePlaybacksView, type PlayerPlaybacksView } from "@/lib/utils/player-observer";
import { PlaybackDetailPanel } from "./playback-detail-panel";
import { DeletePlaybackDialog, DeleteUserPlaybacksDialog } from "./player-delete-dialogs";
import { PlaybacksTable } from "./playbacks-table";
import { RANGE_OPTIONS } from "./player-users-view";
import { usePlaybackPages } from "./use-playback-pages";
import { useUrlView } from "./use-url-view";

/** One user's playbacks. A row opens the playback's error card and timeline. */
export function PlayerUserPlaybacks({ projectId, userKey }: { projectId: string; userKey: string }) {
  const [view, setView] = useUrlView(readPlaybacksView, writePlaybacksView);
  const pages = usePlaybackPages(projectId, userKey, view);
  const [openId, setOpenId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteUserOpen, setDeleteUserOpen] = useState(false);
  const router = useRouter();
  const usersListHref = `/projects/${projectId}/player`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={usersListHref} className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> All users
        </Link>
        <Button variant="danger" size="sm" onClick={() => setDeleteUserOpen(true)}>
          <Trash2 className="h-3.5 w-3.5" /> Delete all playbacks of this user
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-60">
      <Select
          aria-label="Status"
          value={view.status ?? ""}
          onChange={(e) => setView({ ...view, status: (e.target.value || null) as PlayerPlaybacksView["status"] })}
        >
          <option value="">All playbacks</option>
          <option value="red">Player errors</option>
          <option value="yellow">Long buffering</option>
          <option value="green">Normal</option>
        </Select>
      </div>
        <Segmented label="Time range" value={view.range} onChange={(range) => setView({ ...view, range })} options={RANGE_OPTIONS} />
      </div>

      {pages.error && !pages.items ? (
        <ErrorState error={pages.error} title="Unable to load playbacks" description="This user's playbacks could not be loaded." onRetry={pages.reload} />
      ) : !pages.items ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : pages.items.length === 0 ? (
        <EmptyState
          icon={<Clapperboard className="h-5 w-5" />}
          title="No playbacks in this range"
          description="Try a longer time range or another status. Playbacks are kept for 10 days."
        />
      ) : (
        <PlaybacksTable rows={pages.items} onOpen={setOpenId} />
      )}

      {pages.error && pages.items && <p className="text-sm text-red-600">Could not load more: {pages.error.message}</p>}
      {pages.nextCursor && (
        <div className="flex justify-center">
          <Button onClick={pages.loadMore} disabled={pages.loading}>{pages.loading ? "Loading..." : "Load more"}</Button>
        </div>
      )}

      <PlaybackDetailPanel
        projectId={projectId}
        playbackId={openId}
        onClose={() => setOpenId(null)}
        onDelete={(id) => {
          // Close the side panel first so only the confirm dialog is on screen.
          setOpenId(null);
          setDeleteId(id);
        }}
      />
      <DeletePlaybackDialog
        projectId={projectId}
        playbackId={deleteId}
        onClose={() => setDeleteId(null)}
        onDeleted={() => {
          setDeleteId(null);
          pages.reload();
        }}
      />
      <DeleteUserPlaybacksDialog
        projectId={projectId}
        userKey={userKey}
        open={deleteUserOpen}
        onClose={() => setDeleteUserOpen(false)}
        onDeleted={() => router.push(usersListHref)}
      />
    </div>
  );
}
