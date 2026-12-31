"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toApiError, type ApiError } from "@/lib/api/client";
import { getPlayerPlaybacks } from "@/lib/api/player-observer";
import type { PlayerPlaybacksView } from "@/lib/utils/player-observer";
import type { PlayerPlaybackRow } from "@/types";
import type { UserRef } from "@/lib/platforms";

/**
 * One user's playbacks, 50 at a time. "Load more" appends the next page
 * (cursor paging, so new playbacks never shift or repeat rows). A filter
 * change starts again from the first page.
 */
export function usePlaybackPages(projectId: string, userRef: UserRef, view: PlayerPlaybacksView) {
  const [items, setItems] = useState<PlayerPlaybackRow[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // Ignores an answer that arrives after the filters changed again.
  const requestId = useRef(0);

  const load = useCallback(
    async (cursor: string | null) => {
      const id = ++requestId.current;
      setLoading(true);
      setError(null);
      try {
        const page = await getPlayerPlaybacks(projectId, userRef, { range: view.range, status: view.status, cursor });
        if (id !== requestId.current) return;
        setItems((current) => (cursor && current ? [...current, ...page.items] : page.items));
        setNextCursor(page.nextCursor);
      } catch (caught) {
        if (id === requestId.current) setError(toApiError(caught));
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [projectId, userRef, view.range, view.status],
  );

  useEffect(() => {
    setItems(null);
    void load(null);
  }, [load, reloadKey]);

  const loadMore = useCallback(() => {
    if (nextCursor && !loading) void load(nextCursor);
  }, [load, nextCursor, loading]);
  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  return { items, nextCursor, loading, error, loadMore, reload };
}
