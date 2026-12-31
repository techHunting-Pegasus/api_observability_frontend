import type { ApiRequestLog, DeleteLogResponse, DeleteLogsBatchResponse, LogsPage, LogsPageFilters, LogsSummary, SummaryRange } from "@/types";
import { buildLogsPageQuery } from "../utils/logs-health";
import { apiRequest } from "./client";
import { buildQuery } from "./query";
import type { UserRef } from "@/lib/platforms";

const base = (projectId: string) => `/api/v1/monitoring/projects/${encodeURIComponent(projectId)}/logs`;

/** One page of logs with server-side filters, of one user when `user` is given. Pass `cursor` from the previous page to load more. */
export function getLogsPage(projectId: string, user: UserRef | undefined, filters: LogsPageFilters, cursor: string | null, signal?: AbortSignal) {
  return apiRequest<LogsPage>(`${base(projectId)}/page?${buildLogsPageQuery(filters, cursor, user)}`, { signal });
}

/** Totals, chart buckets and top endpoints for the API Health section. */
export function getLogsSummary(projectId: string, user: UserRef | undefined, range: SummaryRange, signal?: AbortSignal) {
  return apiRequest<LogsSummary>(`${base(projectId)}/summary${buildQuery({ range, ...user })}`, { signal });
}

export function getProjectLog(projectId: string, requestId: string, signal?: AbortSignal) {
  return apiRequest<ApiRequestLog>(`${base(projectId)}/${encodeURIComponent(requestId)}`, { signal });
}

export function deleteProjectLog(projectId: string, requestId: string) {
  return apiRequest<DeleteLogResponse>(`${base(projectId)}/${encodeURIComponent(requestId)}`, { method: "DELETE" });
}

/** Deletes up to 100 logs in one request (owner only). */
export function deleteProjectLogsBatch(projectId: string, requestIds: string[]) {
  return apiRequest<DeleteLogsBatchResponse>(`${base(projectId)}/delete-batch`, { method: "POST", body: { requestIds } });
}
