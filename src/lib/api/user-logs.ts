import type { AppUser, AppUsersPage, AppUserType, UserLogLevel, UserLogsPage, UserLogType } from "@/types";
import { apiRequest } from "./client";
import { buildQuery } from "./query";

const usersBase = (projectId: string) => `/api/v1/user-logs/projects/${encodeURIComponent(projectId)}/users`;
const userBase = (projectId: string, userKey: string) => `${usersBase(projectId)}/${encodeURIComponent(userKey)}`;

/** Users of a project, last seen first, 50 per page. Search runs on the server. */
export function getAppUsers(
  projectId: string,
  params: { q?: string; type?: AppUserType | null; page: number },
  signal?: AbortSignal,
) {
  return apiRequest<AppUsersPage>(`${usersBase(projectId)}${buildQuery(params)}`, { signal });
}

export function getAppUser(projectId: string, userKey: string, signal?: AbortSignal) {
  return apiRequest<AppUser>(userBase(projectId, userKey), { signal });
}

/** Turns live debug on or off for one user. */
export function setUserDebug(projectId: string, userKey: string, enabled: boolean) {
  return apiRequest<{ success: boolean; debugEnabled: boolean }>(`${userBase(projectId, userKey)}/debug`, {
    method: "PATCH",
    body: { enabled },
  });
}

/**
 * One user's log lines, 100 per answer. With `after`: only newer lines, oldest
 * first (Realtime). Without it: newest first, or the page before `before` (Saved).
 */
export function getUserLogs(
  projectId: string,
  userKey: string,
  params: { after?: number; before?: number | null; type?: UserLogType | null; level?: UserLogLevel | null; q?: string },
  signal?: AbortSignal,
) {
  return apiRequest<UserLogsPage>(`${userBase(projectId, userKey)}/logs${buildQuery(params)}`, { signal });
}
