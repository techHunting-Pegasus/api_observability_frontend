"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, PageHeader, Skeleton } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";
import { BreakdownCard } from "@/features/analytics/breakdown-card";
import { StackTrace } from "@/features/crashes/stack-trace";
import { FixSuggestionPanel } from "@/features/ai-fix/fix-suggestion-panel";
import { CodeSnippet, type SnippetSelection } from "@/features/source-code/code-snippet";
import { firstAppFrameIndex } from "@/lib/utils/source-snippet";
import { useAsync } from "@/hooks/use-async";
import { useUserScope } from "@/hooks/use-user-scope";
import { toApiError } from "@/lib/api/client";
import { getPerformanceIssue, updatePerformanceIssueStatus } from "@/lib/api/performance";
import { formatCount, formatDateTime, osText } from "@/lib/utils/format";
import { fileAndLine, formatKindValue, kindLabel } from "@/lib/utils/performance-format";
import type { BreakdownValue, PerformanceIssueDetail as Detail, PerformanceIssueStatus, PerformanceReport } from "@/types";

/** One performance issue: where it is in the code, its latest stacks and breakdowns. */
export function PerformanceIssueDetail({ projectId, issueId }: { projectId: string; issueId: string }) {
  const { userRef, basePath } = useUserScope();
  const detail = useAsync((signal) => getPerformanceIssue(projectId, issueId, userRef, signal), [projectId, issueId, userRef]);
  const backLink = (
    <Link href={`${basePath}/performance`} className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
      <ArrowLeft className="h-4 w-4" /> Performance
    </Link>
  );

  if (detail.error && !detail.data) {
    return (
      <div className="space-y-4">
        {backLink}
        <ErrorState error={detail.error} title="Unable to load this issue" description="The performance issue could not be loaded." onRetry={detail.reload} />
      </div>
    );
  }
  if (!detail.data) return <Skeleton className="h-64 w-full" />;

  const setStatus = (status: PerformanceIssueStatus) =>
    detail.setData((current) => (current ? { ...current, issue: { ...current.issue, status } } : current));

  return (
    <div className="space-y-6">
      {backLink}
      <IssueHeader projectId={projectId} data={detail.data} onStatusChanged={setStatus} />
      <SourceAndStack projectId={projectId} data={detail.data} />
      <FixSuggestionPanel projectId={projectId} kind="performance" issueId={issueId} />
      <div className="grid gap-4 lg:grid-cols-3">
        <ValueBreakdown title="Screens" values={detail.data.breakdown.screens} />
        <ValueBreakdown title="App versions" values={detail.data.breakdown.appVersions} />
        <ValueBreakdown title="Devices" values={detail.data.breakdown.devices} />
      </div>
    </div>
  );
}

function IssueHeader({ projectId, data, onStatusChanged }: { projectId: string; data: Detail; onStatusChanged: (status: PerformanceIssueStatus) => void }) {
  const toast = useToast();
  const { userRef } = useUserScope();
  const [saving, setSaving] = useState(false);
  const isOpen = data.issue.status === "open";

  const toggleStatus = async () => {
    const next: PerformanceIssueStatus = isOpen ? "resolved" : "open";
    setSaving(true);
    try {
      await updatePerformanceIssueStatus(projectId, data.issue.id, next);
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
      subtitle={`${kindLabel(data.issue.kind)} · seen ${formatCount(data.issue.eventCount)} time(s) · last ${formatDateTime(data.issue.lastSeenAt)}`}
      actions={
        <Button variant={isOpen ? "primary" : "secondary"} loading={saving} onClick={toggleStatus} title={userRef ? "Changes the status of this issue for all users, not only this one" : undefined}>
          {isOpen ? <CheckCircle2 className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
          {isOpen ? "Mark resolved" : "Reopen"}
        </Button>
      }
    />
  );
}

/** Where the source starts: a leak shows its class definition, others the first app frame. */
function initialSelection(data: Detail): SnippetSelection | null {
  const latest = data.reports[0];
  if (!latest) return null;
  if (data.issue.kind === "leak" && latest.definition) return { reportId: latest.id, frame: "definition" };
  const frame = firstAppFrameIndex(latest.frames);
  return frame === null ? null : { reportId: latest.id, frame };
}

/** "Where in your code" with the selected frame's source, then the stack (click a frame to change it). */
function SourceAndStack({ projectId, data }: { projectId: string; data: Detail }) {
  const [selection, setSelection] = useState<SnippetSelection | null>(() => initialSelection(data));
  return (
    <>
      <CodeLocationCard data={data} projectId={projectId} selection={selection} />
      <LatestReports data={data} selection={selection} onSelectFrame={setSelection} />
    </>
  );
}

/** The answer to "where in my code": class, file, line and function, then the source lines. */
function CodeLocationCard({ data, projectId, selection }: { data: Detail; projectId: string; selection: SnippetSelection | null }) {
  const { issue } = data;
  const latest = data.reports[0];
  const definedIn = latest?.definition ? fileAndLine(latest.definition.file, latest.definition.line) : null;
  const rows = [
    { label: "Class", value: issue.className },
    { label: issue.kind === "leak" ? "Class defined in" : "File : line", value: issue.kind === "leak" ? definedIn : fileAndLine(issue.file, issue.line) },
    { label: "Function", value: issue.functionName },
    { label: "Screen", value: issue.screen },
    { label: "Peak", value: issue.kind === "leak" ? null : formatKindValue(issue.kind, issue.peakValue) },
  ].filter((row) => row.value);

  return (
    <Card title="Where in your code" subtitle={issue.subtitle ?? undefined}>
      {rows.length === 0 ? (
        <p className="text-sm text-ink-soft">Not known yet: upload the dSYM (iOS) or mapping file (Android) of this build (Docs → Crashlytics) and it is filled in automatically.</p>
      ) : (
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
          {rows.map((row) => (
            <div key={row.label} className="contents">
              <dt className="text-ink-soft">{row.label}</dt>
              <dd className="break-all font-mono text-xs leading-5">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {selection && (
        <div className="mt-4">
          <CodeSnippet projectId={projectId} kind="performance" selection={selection} />
        </div>
      )}
    </Card>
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
  if (!report) return <Card title="Stack">No reports kept for this issue (older ones are removed after the retention period).</Card>;

  return (
    <Card
      title={data.issue.kind === "leak" ? "Where it was created" : "Stack"}
      subtitle={reportSubtitle(report)}
      actions={
        data.reports.length > 1 && (
          <select
            aria-label="Choose a report"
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
      <ReportMetrics report={report} />
      <StackTrace
        report={report}
        onSelectFrame={(frame) => onSelectFrame({ reportId: report.id, frame })}
        selectedFrame={selection?.reportId === report.id && typeof selection.frame === "number" ? selection.frame : null}
      />
    </Card>
  );
}

function reportSubtitle(report: PerformanceReport): string {
  const device = [report.deviceModel, osText(report.platform, report.osVersion)].filter(Boolean).join(" · ");
  const version = [report.appVersion, report.buildNumber && `(${report.buildNumber})`].filter(Boolean).join(" ");
  return `${formatDateTime(report.occurredAt)} · ${device || "unknown device"} · app ${version || "unknown"}`;
}

// Extra numbers the SDK sent (e.g. samples taken, live allocations).
function ReportMetrics({ report }: { report: PerformanceReport }) {
  const entries = Object.entries(report.metrics ?? {});
  if (entries.length === 0) return null;
  return (
    <p className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
      {entries.map(([key, value]) => (
        <span key={key}>
          {key}: <b className="text-ink">{String(value)}</b>
        </span>
      ))}
    </p>
  );
}

function ValueBreakdown({ title, values }: { title: string; values: BreakdownValue[] }) {
  const items = values.map((item) => ({ key: item.value, label: item.value, count: item.count }));
  return <BreakdownCard title={title} items={items} loading={false} error={null} onRetry={() => {}} emptyText="No data" />;
}
