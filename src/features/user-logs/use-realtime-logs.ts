"use client";
import { useEffect, useRef, useState } from "react";
import { usePolling } from "@/hooks/use-polling";
import { toApiError, type ApiError } from "@/lib/api/client";
import { getUserLogs } from "@/lib/api/user-logs";
import { addNewLogs } from "@/lib/utils/user-logs";
import type { UserLog } from "@/types";
import type { UserRef } from "@/lib/platforms";

const POLL_MS = 1500;
/** The API answers at most this many lines at once. */
const PAGE_SIZE = 100;
/** After a burst, one poll reads several full pages, but never without end. */
const MAX_PAGES_PER_POLL = 10;

/**
 * The newest log lines of one user, newest first, updated every 1.5 seconds.
 * Starts with the last 100 saved lines, then asks only for lines after the last one it has.
 */
export function useRealtimeLogs(projectId: string, userRef: UserRef, paused: boolean) {
  const [logs, setLogs] = useState<UserLog[] | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [reconnecting, setReconnecting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const lastId = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    setLogs(null);
    setError(null);
    lastId.current = 0;
    getUserLogs(projectId, userRef, {}, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return;
        lastId.current = page.items[0]?.id ?? 0;
        setLogs(page.items);
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) setError(toApiError(caught));
      });
    return () => controller.abort();
  }, [projectId, userRef, reloadKey]);

  async function loadNewLogs() {
    try {
      for (let page = 0; page < MAX_PAGES_PER_POLL; page++) {
        const { items } = await getUserLogs(projectId, userRef, { after: lastId.current });
        setReconnecting(false);
        if (items.length === 0) return;
        lastId.current = items[items.length - 1].id;
        setLogs((current) => addNewLogs(current ?? [], items));
        if (items.length < PAGE_SIZE) return;
      }
    } catch {
      // Keep the lines on screen; the next poll tries again.
      setReconnecting(true);
    }
  }
  usePolling(loadNewLogs, POLL_MS, logs !== null && !paused);

  return {
    logs,
    error,
    reconnecting,
    reload: () => setReloadKey((key) => key + 1),
    /** Empties the screen only; the lines stay in Saved logs. */
    clearScreen: () => setLogs([]),
  };
}
