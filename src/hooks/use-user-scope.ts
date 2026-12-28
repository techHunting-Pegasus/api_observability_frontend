"use client";
import { useParams } from "next/navigation";
import { safeDecode } from "@/lib/utils/url";

/**
 * Which project, and which user of it, the current page is about.
 *
 * Every screen inside a user's dashboard lives under /projects/:id/users/:userKey.
 * Screens read the user from the URL here, pass `userKey` to the API, and build
 * their links from `basePath`, so a link always stays inside the same user.
 */
export function useUserScope() {
  const params = useParams<{ projectId: string; userKey?: string }>();
  // Route params arrive URL-encoded ("priya%40example"); the API needs the real key.
  const userKey = params.userKey ? safeDecode(params.userKey) : undefined;
  const projectPath = `/projects/${params.projectId}`;
  return {
    projectId: params.projectId,
    /** Undefined on project-level pages: the API then answers for the whole project. */
    userKey,
    basePath: userKey ? userPath(params.projectId, userKey) : projectPath,
  };
}

/** Home (Logs tab) of one user's dashboard. */
export function userPath(projectId: string, userKey: string): string {
  return `/projects/${projectId}/users/${encodeURIComponent(userKey)}`;
}
