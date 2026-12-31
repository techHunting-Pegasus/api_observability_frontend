"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { ErrorState, PageHeader, Skeleton } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";
import { useAsync } from "@/hooks/use-async";
import { errorMessage } from "@/lib/api/client";
import { deleteRelease, getRelease } from "@/lib/api/releases";
import { formatCount, formatDateTime, platformLabel } from "@/lib/utils/format";
import type { ReleaseDetail as Detail } from "@/types";
import { DirtyBadge } from "./release-parts";

/** One archived build: its commit, when it was archived and uploaded, and its crash numbers. */
export function ReleaseDetail({ projectId, releaseId }: { projectId: string; releaseId: string }) {
  const detail = useAsync((signal) => getRelease(projectId, releaseId, signal), [projectId, releaseId]);
  const backLink = (
    <Link href={`/projects/${projectId}/releases`} className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
      <ArrowLeft className="h-4 w-4" /> All releases
    </Link>
  );

  if (detail.error && !detail.data) {
    return (
      <div className="space-y-4">
        {backLink}
        <ErrorState error={detail.error} title="Unable to load this release" description="The release could not be loaded." onRetry={detail.reload} />
      </div>
    );
  }
  if (!detail.data) return <Skeleton className="h-64 w-full" />;

  const release = detail.data;
  return (
    <div className="space-y-6">
      {backLink}
      <PageHeader
        title={`${release.appVersion} (${release.buildNumber})`}
        subtitle={`${platformLabel(release.platform)} · ${release.branch ? `Branch ${release.branch}` : "Archived build"}`}
        actions={<DeleteReleaseButton projectId={projectId} releaseId={releaseId} />}
      />
      <ReleaseStats release={release} />
      <div className="grid gap-4 lg:grid-cols-2">
        <CommitCard release={release} />
        <BuildCard release={release} />
      </div>
      <TopCrashIssues projectId={projectId} release={release} />
    </div>
  );
}

function ReleaseStats({ release }: { release: Detail }) {
  const stats = [
    { label: "Crash reports", value: formatCount(release.crashCount) },
    { label: "Crash issues", value: formatCount(release.crashIssueCount) },
    { label: "Performance reports", value: formatCount(release.performanceCount) },
    { label: "Performance issues", value: formatCount(release.performanceIssueCount) },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-lg border border-line bg-white px-4 py-3">
          <p className="text-xs text-ink-soft">{stat.label}</p>
          <p className="mt-1 text-sm font-semibold">{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

function CommitCard({ release }: { release: Detail }) {
  if (!release.gitAvailable) {
    return (
      <Card title="Commit">
        <p className="text-sm text-ink-soft">No git info: the project folder was not a git repository (or had no commit) when it was archived.</p>
      </Card>
    );
  }
  return (
    <Card title="Commit" subtitle="The last git commit when the archive was made.">
      <dl className="space-y-2.5 text-sm">
        <Row label="Hash">
          <span className="break-all font-mono text-xs">{release.commitHash}</span>
          {release.commitHash && <CopyButton size="sm" variant="ghost" text={release.commitHash} />}
        </Row>
        <Row label="Message">{release.commitMessage ?? "—"}</Row>
        <Row label="Author">{release.authorName ?? "—"}</Row>
        <Row label="Email">{release.authorEmail ?? "Not recorded"}</Row>
        <Row label="Committed">{formatDateTime(release.committedAt)}</Row>
        <Row label="Branch">{release.branch ?? "—"}</Row>
        {release.isDirty && (
          <Row label="Working tree">
            <DirtyBadge />
          </Row>
        )}
      </dl>
    </Card>
  );
}

function BuildCard({ release }: { release: Detail }) {
  return (
    <Card title="Build" subtitle="When it was built and when the server received it.">
      <dl className="space-y-2.5 text-sm">
        <Row label="Archived">{formatDateTime(release.archivedAt)}</Row>
        <Row label="First uploaded">{formatDateTime(release.createdAt)}</Row>
        <Row label="Last uploaded">{formatDateTime(release.updatedAt)}</Row>
        <Row label="Archives">{release.archiveCount === 1 ? "1 time" : `${release.archiveCount} times`}</Row>
        <Row label={release.platform === "ios" ? "Build UUIDs" : "Mapping IDs"}>
          {release.buildUuids.length === 0 ? (
            "—"
          ) : (
            <span className="space-y-0.5">
              {release.buildUuids.map((uuid) => (
                <span key={uuid} className="block break-all font-mono text-xs">
                  {uuid}
                </span>
              ))}
            </span>
          )}
        </Row>
      </dl>
    </Card>
  );
}

function TopCrashIssues({ projectId, release }: { projectId: string; release: Detail }) {
  return (
    <Card title="Top crash issues in this build" bodyClassName="p-0">
      {release.topCrashIssues.length === 0 ? (
        <p className="p-4 text-sm text-ink-soft">No crashes reported from this build yet.</p>
      ) : (
        <ul className="divide-y divide-line text-sm">
          {release.topCrashIssues.map((issue) => (
            <li key={issue.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <Link href={`/projects/${projectId}/crashes/${issue.id}`} className="min-w-0 truncate font-medium hover:underline">
                {issue.title}
              </Link>
              <span className="shrink-0 text-xs text-ink-soft">
                {formatCount(issue.reportCount)} crashes · {issue.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Removes the entry (owner only; the server answers 403 to others). Crash reports stay. */
function DeleteReleaseButton({ projectId, releaseId }: { projectId: string; releaseId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [deleting, setDeleting] = useState(false);

  const remove = async () => {
    if (!window.confirm("Delete this release entry? Crash and performance reports are kept.")) return;
    setDeleting(true);
    try {
      await deleteRelease(projectId, releaseId);
      toast.success("Release deleted.");
      router.push(`/projects/${projectId}/releases`);
    } catch (error) {
      toast.error(`Could not delete the release: ${errorMessage(error)}`);
      setDeleting(false);
    }
  };

  return (
    <Button size="sm" variant="ghost" loading={deleting} onClick={() => void remove()}>
      <Trash2 className="h-4 w-4" /> Delete
    </Button>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] items-start gap-2">
      <dt className="text-xs text-ink-soft">{label}</dt>
      <dd className="flex min-w-0 flex-wrap items-center gap-2">{children}</dd>
    </div>
  );
}
