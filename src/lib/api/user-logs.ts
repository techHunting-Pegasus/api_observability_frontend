import type { AppUser, AppUsersPage, AppUserType, UserLogLevel, UserLogsPage, UserLogType } from "@/types";
import { apiRequest } from "./client";
import { buildQuery } from "./query";
import type { Platform, UserRef } from "@/lib/platforms";

const usersBase = (projectId: string) => `/api/v1/user-logs/projects/${encodeURIComponent(projectId)}/users`;
const userBase = (projectId: string, userKey: string) => `${usersBase(projectId)}/${encodeURIComponent(userKey)}`;

/** Users of a project, last seen first, 50 per page. Search runs on the server. */
export function getAppUsers(
  projectId: string,
  params: { q?: string; platform?: Platform | null; type?: AppUserType | null; page: number },
  signal?: AbortSignal,
) {
  return apiRequest<AppUsersPage>(`${usersBase(projectId)}${buildQuery(params)}`, { signal });
}

export function getAppUser(projectId: string, user: UserRef, signal?: AbortSignal) {
  return apiRequest<AppUser>(`${userBase(projectId, user.userKey)}${buildQuery({ platform: user.platform })}`, { signal });
}

/** Turns live debug on or off for one user. */
export function setUserDebug(projectId: string, user: UserRef, enabled: boolean) {
  return apiRequest<{ success: boolean; debugEnabled: boolean }>(`${userBase(projectId, user.userKey)}/debug${buildQuery({ platform: user.platform })}`, {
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
  user: UserRef,
  params: { after?: number; before?: number | null; type?: UserLogType | null; level?: UserLogLevel | null; q?: string },
  signal?: AbortSignal,
) {
  return apiRequest<UserLogsPage>(`${userBase(projectId, user.userKey)}/logs${buildQuery({ ...params, platform: user.platform })}`, { signal });
}
