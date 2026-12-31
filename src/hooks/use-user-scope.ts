"use client";
import { useMemo } from "react";
import { useParams } from "next/navigation";
import { userFromUrlPart, userToUrlPart, type UserRef } from "@/lib/platforms";
import { safeDecode } from "@/lib/utils/url";

/**
 * Which project, and which user of it, the current page is about.
 *
 * Every screen inside a user's dashboard lives under /projects/:id/users/:userKey.
 * Screens read the user (ID and platform) from the URL here, pass it to the API, and
 * build their links from `basePath`, so a link always stays inside the same user.
 */
export function useUserScope() {
  const params = useParams<{ projectId: string; userKey?: string }>();
  // Route params arrive URL-encoded ("priya%40example"); the API needs the real key.
  // Memoized, because screens use the user as a dependency of their requests.
  const userRef = useMemo(() => (params.userKey ? userFromUrlPart(safeDecode(params.userKey)) : undefined), [params.userKey]);
  const projectPath = `/projects/${params.projectId}`;
  return {
    projectId: params.projectId,
    /** Undefined on project-level pages: the API then answers for the whole project. */
    userRef,
    basePath: userRef ? userPath(params.projectId, userRef) : projectPath,
  };
}

/** Home (Logs tab) of one user's dashboard. */
export function userPath(projectId: string, user: UserRef): string {
  return `/projects/${projectId}/users/${userToUrlPart(user)}`;
}
