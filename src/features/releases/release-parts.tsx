/** Small pieces shared by the release list and detail. */

/** First 7 characters, like `git log --oneline`. */
export function shortHash(hash: string | null): string {
  return hash ? hash.slice(0, 7) : "—";
}

/** Shown when the archive had uncommitted changes, so the build may not match the commit. */
export function DirtyBadge() {
  return (
    <span
      className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200"
      title="The project had uncommitted changes when it was archived, so this build may not match the commit exactly."
    >
      uncommitted changes
    </span>
  );
}
