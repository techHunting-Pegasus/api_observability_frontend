import type { AiFixStatus, FixSuggestion, SourceIssueKind } from "@/types";
import { apiRequest } from "./client";

const suggestionPath = (projectId: string, kind: SourceIssueKind, issueId: string) =>
  `/api/v1/ai-fix/projects/${encodeURIComponent(projectId)}/${kind}/${encodeURIComponent(issueId)}`;

/** Whether the server has any AI provider configured (hides the button when not). */
export function getAiFixStatus(signal?: AbortSignal) {
  return apiRequest<AiFixStatus>("/api/v1/ai-fix/status", { signal });
}

/** The cached suggestion for an issue; 404 when there is none yet. */
export function getFixSuggestion(projectId: string, kind: SourceIssueKind, issueId: string, signal?: AbortSignal) {
  return apiRequest<FixSuggestion>(suggestionPath(projectId, kind, issueId), { signal });
}

/** Asks the AI (or gets the cached answer). `refresh` asks again after 10 minutes. */
export function requestFixSuggestion(projectId: string, kind: SourceIssueKind, issueId: string, refresh = false) {
  return apiRequest<FixSuggestion>(`${suggestionPath(projectId, kind, issueId)}${refresh ? "?refresh=true" : ""}`, { method: "POST" });
}
