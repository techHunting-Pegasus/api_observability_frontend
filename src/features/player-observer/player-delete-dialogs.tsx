"use client";
import { ConfirmDialog } from "@/components/ui/overlay";
import { deletePlayerPlayback, deletePlayerUserPlaybacks } from "@/lib/api/player-observer";
import type { UserRef } from "@/lib/platforms";

/** Confirm before deleting one playback. Same dialog as deleting a log. */
export function DeletePlaybackDialog({ projectId, playbackId, onClose, onDeleted }: { projectId: string; playbackId: string | null; onClose: () => void; onDeleted: () => void }) {
  return (
    <ConfirmDialog
      open={playbackId !== null}
      title="Delete this playback?"
      confirmLabel="Delete playback"
      errorTitle="Unable to delete playback"
      onClose={onClose}
      onConfirm={async () => {
        if (!playbackId) return;
        await deletePlayerPlayback(projectId, playbackId);
        onDeleted();
      }}
    >
      <p>This playback, its error details and its timeline will be removed from Player Observer.</p>
      <p className="font-medium text-ink">This action cannot be undone.</p>
    </ConfirmDialog>
  );
}

/** Confirm before deleting every playback of one user, in every time range. */
export function DeleteUserPlaybacksDialog({ projectId, userRef, open, onClose, onDeleted }: { projectId: string; userRef: UserRef; open: boolean; onClose: () => void; onDeleted: (deleted: number) => void }) {
  return (
    <ConfirmDialog
      open={open}
      title="Delete all playbacks of this user?"
      confirmLabel="Delete all playbacks"
      errorTitle="Unable to delete playbacks"
      onClose={onClose}
      onConfirm={async () => onDeleted((await deletePlayerUserPlaybacks(projectId, userRef)).deleted)}
    >
      <p>Every playback of this user is deleted, in all time ranges (not only the playbacks shown on this page).</p>
      <div>
        <p className="mb-1 text-xs font-medium">User</p>
        <code className="block break-all rounded-md border border-line bg-canvas px-2.5 py-2 font-mono text-xs text-ink">{userRef.userKey}</code>
      </div>
      <p className="font-medium text-ink">This action cannot be undone.</p>
    </ConfirmDialog>
  );
}
