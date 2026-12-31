"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useUserScope } from "@/hooks/use-user-scope";
import { toApiError, type ApiError } from "@/lib/api/client";
import { getLogsPage } from "@/lib/api/logs";
import type { ApiRequestLog, LogsPageFilters } from "@/types";

export interface LogsPageState {
  logs: ApiRequestLog[];
  /** True only for the first page of a new filter (table shows a skeleton). */
  loading: boolean;
  /** True while "Load more" fetches the next page (table stays visible). */
  loadingMore: boolean;
  error: ApiError | null;
  /** Error from "Load more"; shown beside the button so the loaded rows stay. */
  loadMoreError: ApiError | null;
  hasMore: boolean;
  loadMore: () => void;
  reload: () => void;
  /** Removes rows locally after a delete, without refetching. */
  removeLogs: (requestIds: Set<string>) => void;
}

/**
 * Loads the logs of the user in the URL page by page with server-side filters.
 * Changing a filter starts again from page 1 and aborts any request still
 * running, so a slow old answer can never overwrite a newer one.
 */
export function useLogsPage(projectId: string, filters: LogsPageFilters, refreshKey: number): LogsPageState {
  const { userRef } = useUserScope();
  const [logs, setLogs] = useState<ApiRequestLog[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<ApiError | null>(null);
  const [nonce, setNonce] = useState(0);
  const moreController = useRef<AbortController | null>(null);

  // First page: runs on mount and whenever the project, filters or refresh change.
  useEffect(() => {
    const controller = new AbortController();
    moreController.current?.abort();
    setLoading(true);
    setError(null);
    setLoadMoreError(null);

    getLogsPage(projectId, userRef, filters, null, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return;
        setLogs(page.items);
        setCursor(page.nextCursor);
        setLoading(false);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setError(toApiError(e));
        setLoading(false);
      });

    return () => controller.abort();
  }, [projectId, userRef, filters, refreshKey, nonce]);

  // Abort a pending "Load more" when the page unmounts.
  useEffect(() => () => moreController.current?.abort(), []);

  const loadMore = useCallback(() => {
    if (!cursor || loadingMore) return;
    const controller = new AbortController();
    moreController.current = controller;
    setLoadingMore(true);
    setLoadMoreError(null);

    getLogsPage(projectId, userRef, filters, cursor, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return;
        setLogs((current) => [...current, ...page.items]);
        setCursor(page.nextCursor);
        setLoadingMore(false);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setLoadMoreError(toApiError(e));
        setLoadingMore(false);
      });
  }, [projectId, userRef, filters, cursor, loadingMore]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  const removeLogs = useCallback((requestIds: Set<string>) => {
    setLogs((current) => current.filter((log) => !requestIds.has(log.requestId)));
  }, []);

  return { logs, loading, loadingMore, error, loadMoreError, hasMore: cursor !== null, loadMore, reload, removeLogs };
}
