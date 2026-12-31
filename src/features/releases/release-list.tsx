"use client";
import { useState } from "react";
import Link from "next/link";
import { Rocket, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Input } from "@/components/ui/form";
import { useAsync } from "@/hooks/use-async";
import { useDebounced } from "@/hooks/use-debounced";
import { getReleases } from "@/lib/api/releases";
import { cn } from "@/lib/utils/cn";
import { formatCount, formatDateTime } from "@/lib/utils/format";
import type { Release } from "@/types";
import { DirtyBadge, shortHash } from "./release-parts";
import { PlatformBadge } from "@/components/ui/platform-badge";
import { PlatformSwitch } from "@/components/ui/platform-switch";
import type { Platform } from "@/lib/platforms";

const PAGE_SIZE = 25;

/** Paged, searchable list of a project's archived builds, newest first. */
export function ReleaseList({ projectId }: { projectId: string }) {
  const [page, setPage] = useState(1);
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [searchText, setSearchText] = useState("");
  const search = useDebounced(searchText.trim(), 300);
  const releases = useAsync(
    (signal) => getReleases(projectId, { page, limit: PAGE_SIZE, search, platform: platform ?? undefined }, signal),
    [projectId, page, search, platform],
  );
  const lastPage = releases.data ? Math.max(1, Math.ceil(releases.data.total / PAGE_SIZE)) : 1;

  const changePlatform = (next: Platform | null) => {
    setPlatform(next);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <PlatformSwitch value={platform} onChange={changePlatform} />
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ink-faint" />
          <Input
            aria-label="Search releases"
            placeholder="Version, build, commit, author or branch"
            className="pl-8"
            value={searchText}
            maxLength={100}
            onChange={(event) => {
              setSearchText(event.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {releases.error && !releases.data ? (
        <ErrorState error={releases.error} title="Unable to load releases" description="The release list could not be loaded." onRetry={releases.reload} />
      ) : !releases.data ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : releases.data.items.length === 0 ? (
        <EmptyState
          icon={<Rocket className="h-5 w-5" />}
          title={search ? "No release matches this search" : "No releases yet"}
          description={
            search
              ? "Try a version, build number, commit hash, author or branch."
              : "iOS: make an Archive in Xcode (Product → Archive). Android: run assembleRelease or bundleRelease. The SDK's build script reports it here with its last git commit."
          }
        />
      ) : (
        <ReleaseTable releases={releases.data.items} projectId={projectId} dimmed={releases.loading} />
      )}

      {releases.data && releases.data.total > PAGE_SIZE && (
        <div className="flex items-center justify-end gap-2 text-sm text-ink-soft">
          <span>
            Page {page} of {lastPage} · {formatCount(releases.data.total)} releases
          </span>
          <Button size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <Button size="sm" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

function ReleaseTable({ releases, projectId, dimmed }: { releases: Release[]; projectId: string; dimmed: boolean }) {
  return (
    <div className={cn("overflow-x-auto rounded-lg border border-line bg-white transition-opacity", dimmed && "opacity-50")}>
      <table className="w-full min-w-[980px] text-left text-sm">
        <thead className="border-b border-line bg-canvas/60 text-xs text-ink-soft">
          <tr>
            <th className="px-4 py-2.5 font-medium">Release</th>
            <th className="px-3 py-2.5 font-medium">Commit</th>
            <th className="px-3 py-2.5 font-medium">Author</th>
            <th className="px-3 py-2.5 font-medium">Committed</th>
            <th className="px-3 py-2.5 font-medium">Archived / uploaded</th>
            <th className="px-3 py-2.5 text-right font-medium">Crashes</th>
            <th className="px-4 py-2.5 text-right font-medium">Perf.</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {releases.map((release) => (
            <ReleaseRow key={release.id} release={release} projectId={projectId} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReleaseRow({ release, projectId }: { release: Release; projectId: string }) {
  return (
    <tr className="align-top hover:bg-canvas/60">
      <td className="px-4 py-3">
        <Link href={`/projects/${projectId}/releases/${release.id}`} className="font-medium text-ink hover:underline">
          {release.appVersion} ({release.buildNumber})
        </Link>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-faint">
          <PlatformBadge platform={release.platform} />
          {release.archiveCount > 1 && <span>archived {release.archiveCount}×</span>}
          {release.isDirty && <DirtyBadge />}
        </div>
      </td>
      <td className="max-w-xs px-3 py-3">
        {release.gitAvailable ? (
          <>
            <span className="font-mono text-xs text-ink">{shortHash(release.commitHash)}</span>
            {release.branch && <span className="ml-2 text-xs text-ink-soft">{release.branch}</span>}
            <span className="block truncate text-xs text-ink-soft" title={release.commitMessage ?? undefined}>
              {release.commitMessage ?? "—"}
            </span>
          </>
        ) : (
          <span className="text-xs text-ink-faint">No git info</span>
        )}
      </td>
      <td className="max-w-[220px] px-3 py-3">
        <span className="block truncate">{release.authorName ?? "—"}</span>
        {release.authorEmail && <span className="block truncate text-xs text-ink-soft">{release.authorEmail}</span>}
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-ink-soft">{formatDateTime(release.committedAt)}</td>
      <td className="whitespace-nowrap px-3 py-3 text-ink-soft">
        <span className="block">{formatDateTime(release.archivedAt)}</span>
        <span className="block text-xs text-ink-faint" title={`First uploaded ${formatDateTime(release.createdAt)}`}>
          uploaded {formatDateTime(release.updatedAt)}
        </span>
      </td>
      <td className="px-3 py-3 text-right tabular-nums">{formatCount(release.crashCount)}</td>
      <td className="px-4 py-3 text-right tabular-nums">{formatCount(release.performanceCount)}</td>
    </tr>
  );
}
