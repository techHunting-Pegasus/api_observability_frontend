"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDebounced } from "@/hooks/use-debounced";
import { readViewState, writeViewState } from "@/lib/utils/logs-health";
import type { LogsPageFilters, SummaryRange } from "@/types";

const SEARCH_DEBOUNCE_MS = 300;

/**
 * Keeps the time range and log filters in the page URL, so a filtered view
 * survives a refresh and can be shared as a link. The search box is
 * debounced: the URL (and the request) only change after typing pauses.
 */
export function useLogsViewState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const paramsKey = searchParams.toString();

  // Re-created only when the URL really changes, so data hooks don't refetch on every render.
  const { range, filters } = useMemo(() => readViewState(new URLSearchParams(paramsKey)), [paramsKey]);

  const update = useCallback(
    (nextRange: SummaryRange, nextFilters: LogsPageFilters) => {
      const query = writeViewState(nextRange, nextFilters);
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  const setRange = useCallback((next: SummaryRange) => update(next, filters), [update, filters]);
  const setFilters = useCallback((next: LogsPageFilters) => update(range, next), [update, range]);

  const [searchText, setSearchText] = useState(filters.query);
  const debouncedSearch = useDebounced(searchText, SEARCH_DEBOUNCE_MS);

  useEffect(() => {
    if (debouncedSearch.trim() !== filters.query) setFilters({ ...filters, query: debouncedSearch.trim() });
    // Only the typed text should trigger this, not filter changes made elsewhere.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // Back/forward navigation changes the URL; keep the box in sync with it.
  useEffect(() => {
    setSearchText((current) => (current.trim() === filters.query ? current : filters.query));
  }, [filters.query]);

  return { range, filters, setRange, setFilters, searchText, setSearchText };
}
