"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toApiError, type ApiError } from "@/lib/api/client";
import { getUserLogs } from "@/lib/api/user-logs";
import type { LogFilter } from "@/lib/utils/user-logs";
import type { UserLog } from "@/types";
import type { UserRef } from "@/lib/platforms";

/**
 * One user's saved lines, newest first, 100 at a time. "Load older" appends the
 * next page. A filter change starts again from the newest line.
 */
export function useSavedLogs(projectId: string, userRef: UserRef, { type, level, q }: LogFilter) {
  const [logs, setLogs] = useState<UserLog[] | null>(null);
  const [nextBefore, setNextBefore] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  // Ignores an answer that arrives after the filters changed again.
  const requestId = useRef(0);

  const load = useCallback(
    async (before: number | null) => {
      const id = ++requestId.current;
      setLoading(true);
      setError(null);
      try {
        const page = await getUserLogs(projectId, userRef, { before, type, level, q });
        if (id !== requestId.current) return;
        setLogs((current) => (before && current ? [...current, ...page.items] : page.items));
        setNextBefore(page.nextBefore);
      } catch (caught) {
        if (id === requestId.current) setError(toApiError(caught));
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [projectId, userRef, type, level, q],
  );

  useEffect(() => {
    void load(null);
  }, [load]);

  return { logs, loading, error, hasOlder: nextBefore !== null, loadOlder: () => void load(nextBefore), reload: () => void load(null) };
}
