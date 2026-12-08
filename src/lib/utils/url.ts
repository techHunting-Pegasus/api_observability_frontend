/** decodeURIComponent that returns the input instead of throwing on malformed values like "100%". */
export function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** `pathname?query`, or just `pathname` when the query is empty. */
export function withQuery(pathname: string, query: string): string {
  return query ? `${pathname}?${query}` : pathname;
}

/**
 * Changes only the query string of the current page, in place.
 *
 * Why not router.replace: every project page is a dynamic route, so
 * router.replace makes a server round trip (slow on a cold Vercel function).
 * While that request is pending, a sidebar click can be overridden by it, so
 * the tab "does not open". Next.js syncs native history.replaceState with
 * useSearchParams, so the page still re-reads its filters, with no request.
 */
export function replaceQueryInPlace(pathname: string, query: string): void {
  // The page may already have moved on (a sidebar click landed first): never pull it back.
  if (window.location.pathname !== pathname) return;
  // Next.js docs pass null as state: Next keeps its own router state on the entry.
  window.history.replaceState(null, "", withQuery(pathname, query));
}
