"use client";
import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Keeps a view's filters in the page URL, so a filtered view survives a
 * refresh and can be shared as a link. `read` and `write` are the pure
 * helpers from lib/utils/player-observer.
 */
export function useUrlView<T>(read: (params: URLSearchParams) => T, write: (view: T) => string) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const paramsKey = searchParams.toString();

  // Re-created only when the URL really changes, so data hooks don't refetch on every render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const view = useMemo(() => read(new URLSearchParams(paramsKey)), [paramsKey]);

  const setView = useCallback(
    (next: T) => {
      const query = write(next);
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [router, pathname, write],
  );

  return [view, setView] as const;
}
