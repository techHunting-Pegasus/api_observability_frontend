import type { SnippetFrame, SourceIssueKind, SourceSnippet } from "@/types";
import { apiRequest } from "./client";
import { buildQuery } from "./query";

/** Uploaded source lines around one frame of a crash or performance report. */
export function getSourceSnippet(
  projectId: string,
  params: { kind: SourceIssueKind; reportId: string; frame: SnippetFrame; context?: number },
  signal?: AbortSignal,
) {
  const query = buildQuery({ ...params, frame: String(params.frame) });
  return apiRequest<SourceSnippet>(`/api/v1/source/projects/${encodeURIComponent(projectId)}/snippet${query}`, { signal });
}
