import type { CrashIssueDetail, CrashIssuePage, CrashIssueStatus, DsymPage } from "@/types";
import { apiRequest } from "./client";
import { buildQuery } from "./query";

const crashesBase = (projectId: string) => `/api/v1/crashes/projects/${encodeURIComponent(projectId)}`;

/** Paged crash issues, most recently seen first. Server-side paging keeps the page light. */
export function getCrashIssues(
  projectId: string,
  params: { userKey?: string; status?: CrashIssueStatus; page: number; limit: number },
  signal?: AbortSignal,
) {
  return apiRequest<CrashIssuePage>(`${crashesBase(projectId)}/issues${buildQuery(params)}`, { signal });
}

/** One issue with its latest reports (stack traces) and breakdowns; only one user's when `userKey` is given. */
export function getCrashIssue(projectId: string, issueId: string, userKey: string | undefined, signal?: AbortSignal) {
  return apiRequest<CrashIssueDetail>(`${crashesBase(projectId)}/issues/${encodeURIComponent(issueId)}${buildQuery({ userKey })}`, { signal });
}

/** Resolve or reopen an issue. */
export function updateCrashIssueStatus(projectId: string, issueId: string, status: CrashIssueStatus) {
  return apiRequest<{ success: boolean; status: CrashIssueStatus }>(
    `${crashesBase(projectId)}/issues/${encodeURIComponent(issueId)}`,
    { method: "PATCH", body: { status } },
  );
}

/** Uploaded dSYMs of a project, newest first. */
export function getDsyms(projectId: string, page: { page: number; limit: number }, signal?: AbortSignal) {
  return apiRequest<DsymPage>(`/api/v1/symbols/projects/${encodeURIComponent(projectId)}/dsyms${buildQuery(page)}`, { signal });
}
