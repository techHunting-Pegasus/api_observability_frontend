import type { ReleaseDetail, ReleasePage } from "@/types";
import { apiRequest } from "./client";
import { buildQuery } from "./query";
import type { Platform } from "@/lib/platforms";

const releasesBase = (projectId: string) => `/api/v1/releases/projects/${encodeURIComponent(projectId)}`;

/** Archived builds of a project, newest first. Paged and searched on the server. */
export function getReleases(projectId: string, params: { page: number; limit: number; search?: string; platform?: Platform }, signal?: AbortSignal) {
  return apiRequest<ReleasePage>(`${releasesBase(projectId)}${buildQuery(params)}`, { signal });
}

/** One release with its crash and performance numbers. */
export function getRelease(projectId: string, releaseId: string, signal?: AbortSignal) {
  return apiRequest<ReleaseDetail>(`${releasesBase(projectId)}/${encodeURIComponent(releaseId)}`, { signal });
}

/** Removes a release entry (project owner only). Crash reports are kept. */
export function deleteRelease(projectId: string, releaseId: string) {
  return apiRequest<{ deleted: boolean }>(`${releasesBase(projectId)}/${encodeURIComponent(releaseId)}`, { method: "DELETE" });
}
