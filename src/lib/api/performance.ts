import type {
  PerformanceIssueDetail,
  PerformanceIssuePage,
  PerformanceIssueStatus,
  PerformanceMetric,
  PerformanceSummary,
  PerformanceTab,
} from "@/types";
import { apiRequest } from "./client";
import { buildQuery } from "./query";
import type { UserRef } from "@/lib/platforms";

const performanceBase = (projectId: string) => `/api/v1/performance/projects/${encodeURIComponent(projectId)}`;

/** Totals, chart series and heaviest screens for one metric. Aggregated on the server. */
export function getPerformanceSummary(
  projectId: string,
  params: Partial<UserRef> & { metric: PerformanceMetric; from: string; to: string },
  signal?: AbortSignal,
) {
  return apiRequest<PerformanceSummary>(`${performanceBase(projectId)}/summary${buildQuery(params)}`, { signal });
}

/** Paged issues of one tab, most recently seen first. */
export function getPerformanceIssues(
  projectId: string,
  params: Partial<UserRef> & { tab: PerformanceTab; status?: PerformanceIssueStatus; page: number; limit: number },
  signal?: AbortSignal,
) {
  return apiRequest<PerformanceIssuePage>(`${performanceBase(projectId)}/issues${buildQuery(params)}`, { signal });
}

/** One issue with its latest reports (stacks) and breakdowns; only one user's when `user` is given. */
export function getPerformanceIssue(projectId: string, issueId: string, user: UserRef | undefined, signal?: AbortSignal) {
  return apiRequest<PerformanceIssueDetail>(`${performanceBase(projectId)}/issues/${encodeURIComponent(issueId)}${buildQuery({ ...user })}`, { signal });
}

/** Resolve or reopen an issue. */
export function updatePerformanceIssueStatus(projectId: string, issueId: string, status: PerformanceIssueStatus) {
  return apiRequest<{ success: boolean; status: PerformanceIssueStatus }>(
    `${performanceBase(projectId)}/issues/${encodeURIComponent(issueId)}`,
    { method: "PATCH", body: { status } },
  );
}
