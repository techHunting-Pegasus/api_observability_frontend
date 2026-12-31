"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, PageHeader, Skeleton } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";
import { BreakdownCard } from "@/features/analytics/breakdown-card";
import { useAsync } from "@/hooks/use-async";
import { useUserScope } from "@/hooks/use-user-scope";
import { toApiError } from "@/lib/api/client";
import { getCrashIssue, updateCrashIssueStatus } from "@/lib/api/crashes";
import { crashKind } from "@/lib/utils/crash-frames";
import { formatCount, formatDateTime, osText, platformLabel } from "@/lib/utils/format";
import type { BreakdownValue, CrashIssueDetail as Detail, CrashIssueStatus } from "@/types";
import { FixSuggestionPanel } from "@/features/ai-fix/fix-suggestion-panel";
import { CodeSnippet, type SnippetSelection } from "@/features/source-code/code-snippet";
import { firstAppFrameIndex } from "@/lib/utils/source-snippet";
import { FullStack } from "./full-stack";
import { StackTrace } from "./stack-trace";

/** One crash issue: summary, resolve button, latest stack traces and breakdowns. */
export function CrashIssueDetail({ projectId, issueId }: { projectId: string; issueId: string }) {
  const { userRef, basePath } = useUserScope();
  const detail = useAsync((signal) => getCrashIssue(projectId, issueId, userRef, signal), [projectId, issueId, userRef]);
  const backLink = (
    <Link href={userRef ? `${basePath}/crashes` : `${basePath}/releases`} className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
      <ArrowLeft className="h-4 w-4" /> {userRef ? "All crashes" : "Releases"}
    </Link>
  );

  if (detail.error && !detail.data) {
    return (
      <div className="space-y-4">
        {backLink}
        <ErrorState error={detail.error} title="Unable to load this crash" description="The crash issue could not be loaded." onRetry={detail.reload} />
      </div>
    );
  }
  if (!detail.data) {
    return <Skeleton className="h-64 w-full" />;
  }

  const setStatus = (status: CrashIssueStatus) =>
    detail.setData((current) => (current ? { ...current, issue: { ...current.issue, status } } : current));

  return (
    <div className="space-y-6">
      {backLink}
      <IssueHeader projectId={projectId} data={detail.data} onStatusChanged={setStatus} />
      <IssueStats data={detail.data} />
      <SourceAndStack projectId={projectId} data={detail.data} />
      <FixSuggestionPanel projectId={projectId} kind="crash" issueId={issueId} />
      <div className="grid gap-4 lg:grid-cols-3">
        <ValueBreakdown title="App versions" values={detail.data.breakdown.appVersions} />
        <ValueBreakdown title={`${platformLabel(detail.data.issue.platform)} versions`} values={detail.data.breakdown.osVersions} />
        <ValueBreakdown title="Devices" values={detail.data.breakdown.devices} />
      </div>
    </div>
  );
}

function IssueHeader({
  projectId,
  data,
  onStatusChanged,
}: {
  projectId: string;
  data: Detail;
  onStatusChanged: (status: CrashIssueStatus) => void;
}) {
  const toast = useToast();
  const { userRef } = useUserScope();
  const [saving, setSaving] = useState(false);
  const isOpen = data.issue.status === "open";

  const toggleStatus = async () => {
    const next: CrashIssueStatus = isOpen ? "resolved" : "open";
    setSaving(true);
    try {
      await updateCrashIssueStatus(projectId, data.issue.id, next);
      onStatusChanged(next);
      toast.success(next === "resolved" ? "Marked as resolved for all users." : "Issue reopened for all users.");
    } catch (error) {
      toast.error(`Could not update the issue: ${toApiError(error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageHeader
      title={data.issue.title}
      subtitle={data.issue.subtitle}
      actions={
        <Button variant={isOpen ? "primary" : "secondary"} loading={saving} onClick={toggleStatus} title={userRef ? "Changes the status of this issue for all users, not only this one" : undefined}>
          {isOpen ? <CheckCircle2 className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
          {isOpen ? "Mark resolved" : "Reopen"}
        </Button>
      }
    />
  );
}

function IssueStats({ data }: { data: Detail }) {
  const stats = [
    { label: "Crashes", value: formatCount(data.issue.eventCount) },
    { label: "Users affected (all users)", value: formatCount(data.issue.affectedUsers) },
    { label: "First seen", value: formatDateTime(data.issue.firstSeenAt) },
    { label: "Last seen", value: formatDateTime(data.issue.lastSeenAt) },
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

/**
 * "Where in your code" (the source of the selected frame, first app frame of
 * the latest crash by default) above the stack. Clicking an app frame shows its code.
 */
function SourceAndStack({ projectId, data }: { projectId: string; data: Detail }) {
  const latest = data.reports[0];
  const firstFrame = latest ? firstAppFrameIndex(latest.frames) : null;
  const [selection, setSelection] = useState<SnippetSelection | null>(
    latest && firstFrame !== null ? { reportId: latest.id, frame: firstFrame } : null,
  );
  return (
    <>
      <Card title="Where in your code" subtitle="Click an app frame in the stack to see its code.">
        {selection ? (
          <CodeSnippet projectId={projectId} kind="crash" selection={selection} />
        ) : (
          <p className="text-sm text-ink-soft">No frame of your app's code with a file and line in this crash yet.</p>
        )}
      </Card>
      <LatestReports data={data} selection={selection} onSelectFrame={setSelection} />
    </>
  );
}

function LatestReports({
  data,
  selection,
  onSelectFrame,
}: {
  data: Detail;
  selection: SnippetSelection | null;
  onSelectFrame: (selection: SnippetSelection) => void;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const report = data.reports[selectedIndex];
  if (!report) return <Card title="Stack trace">No crash reports kept for this issue (older ones are removed after the retention period).</Card>;

  const device = [report.deviceModel, osText(report.platform, report.osVersion)].filter(Boolean).join(" · ");
  const version = [report.appVersion, report.buildNumber && `(${report.buildNumber})`].filter(Boolean).join(" ");

  return (
    <Card
      title={`Stack trace · ${crashKind(report)}`}
      subtitle={`${formatDateTime(report.occurredAt)} · ${device || "unknown device"} · app ${version || "unknown"}`}
      actions={
        data.reports.length > 1 && (
          <select
            aria-label="Choose a crash report"
            className="h-8 rounded-md border border-line-strong bg-white px-2 text-xs"
            value={selectedIndex}
            onChange={(event) => setSelectedIndex(Number(event.target.value))}
          >
            {data.reports.map((item, index) => (
              <option key={item.id} value={index}>
                {formatDateTime(item.occurredAt)}
              </option>
            ))}
          </select>
        )
      }
    >
      {report.reason && report.reason !== data.issue.subtitle && <p className="mb-3 text-sm text-ink-soft">{report.reason}</p>}
      <StackTrace
        report={report}
        onSelectFrame={(frame) => onSelectFrame({ reportId: report.id, frame })}
        selectedFrame={selection?.reportId === report.id && typeof selection.frame === "number" ? selection.frame : null}
      />
      {report.readableStack && <FullStack text={report.readableStack} />}
    </Card>
  );
}

function ValueBreakdown({ title, values }: { title: string; values: BreakdownValue[] }) {
  const items = values.map((item) => ({ key: item.value, label: item.value, count: item.count }));
  return <BreakdownCard title={title} items={items} loading={false} error={null} onRetry={() => {}} emptyText="No data" />;
}
