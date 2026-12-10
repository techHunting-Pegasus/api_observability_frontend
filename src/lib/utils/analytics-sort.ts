import type { EventSummary } from "@/types";

/** Milliseconds for a "last seen" time; a missing or bad date counts as oldest so it sinks to the bottom. */
function lastSeenMs(event: EventSummary): number {
  const ms = Date.parse(event.lastSeenAt);
  return Number.isNaN(ms) ? -Infinity : ms;
}

/**
 * Returns a new list with the most recently seen event first.
 * Sorting happens in the browser because the backend already returns the whole events list in one response
 * (no server paging), so the order stays correct across every "Show more" page.
 * Ties fall back to the event name so the order never jumps between reloads.
 */
export function sortEventsByLatest(events: EventSummary[]): EventSummary[] {
  return [...events].sort((a, b) => lastSeenMs(b) - lastSeenMs(a) || a.name.localeCompare(b.name));
}
