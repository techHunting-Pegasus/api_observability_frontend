import type { PlayerDeleteResponse, PlayerPlaybackDetail, PlayerPlaybacksPage, PlayerRange, PlayerSummary, PlayerUsersPage } from "@/types";
import { apiRequest } from "./client";
import { buildQuery } from "./query";
import type { UserRef } from "@/lib/platforms";

const playerBase = (projectId: string) => `/api/v1/player/projects/${encodeURIComponent(projectId)}`;

/** Totals strip and the top problems card. */
export function getPlayerSummary(projectId: string, range: PlayerRange, signal?: AbortSignal) {
  return apiRequest<PlayerSummary>(`${playerBase(projectId)}/summary${buildQuery({ range })}`, { signal });
}

/** Users who played a video, 50 per page. Search and filters run on the server. */
export function getPlayerUsers(
  projectId: string,
  params: { range: PlayerRange; q?: string; status?: string | null; type?: string | null; page: number },
  signal?: AbortSignal,
) {
  return apiRequest<PlayerUsersPage>(`${playerBase(projectId)}/users${buildQuery(params)}`, { signal });
}

/** One user's playbacks, newest first, cursor paged. */
export function getPlayerPlaybacks(
  projectId: string,
  user: UserRef,
  params: { range: PlayerRange; status?: string | null; cursor?: string | null },
  signal?: AbortSignal,
) {
  const path = `${playerBase(projectId)}/users/${encodeURIComponent(user.userKey)}/playbacks${buildQuery({ ...params, platform: user.platform })}`;
  return apiRequest<PlayerPlaybacksPage>(path, { signal });
}

/** One playback with its timeline and readable error. */
export function getPlayerPlayback(projectId: string, playbackId: string, signal?: AbortSignal) {
  return apiRequest<PlayerPlaybackDetail>(`${playerBase(projectId)}/playbacks/${encodeURIComponent(playbackId)}`, { signal });
}

/** Deletes one playback (project owner only). */
export function deletePlayerPlayback(projectId: string, playbackId: string) {
  return apiRequest<PlayerDeleteResponse>(`${playerBase(projectId)}/playbacks/${encodeURIComponent(playbackId)}`, { method: "DELETE" });
}

/** Deletes every playback of one user or guest device (project owner only). */
export function deletePlayerUserPlaybacks(projectId: string, user: UserRef) {
  return apiRequest<PlayerDeleteResponse>(`${playerBase(projectId)}/users/${encodeURIComponent(user.userKey)}/playbacks${buildQuery({ platform: user.platform })}`, { method: "DELETE" });
}
