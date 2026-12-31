import type { UserRef } from "@/lib/platforms";
import type { LogSortOrder, LogStatusFilter, LogsPageFilters, SummaryRange } from "@/types";

// Pure helpers for the API Health section and the logs filters.
// No React here, so they are covered by fast unit tests.

/** A request at or above this duration is "slow" (matches the amber colour in the log table). */
export const SLOW_REQUEST_MS = 1000;

export const PAGE_SIZE = 50;

export const SUMMARY_RANGES: SummaryRange[] = ["1h", "24h", "7d"];

export const RANGE_LABELS: Record<SummaryRange, string> = { "1h": "Last hour", "24h": "Last 24 hours", "7d": "Last 7 days" };

export const STATUS_FILTER_LABELS: Record<LogStatusFilter, string> = {
  "2xx": "2xx Success",
  "4xx": "4xx Client error",
  "5xx": "5xx Server error",
  failed: "No response",
};

export const DEFAULT_FILTERS: LogsPageFilters = { status: null, slowOnly: false, query: "", order: "newest" };

/** Query string for GET .../logs/page. Only non-default values are sent. */
export function buildLogsPageQuery(filters: LogsPageFilters, cursor: string | null, user?: UserRef): string {
  const params = new URLSearchParams({ limit: String(PAGE_SIZE) });
  if (filters.status) params.set("status", filters.status);
  if (filters.slowOnly) params.set("minDurationMs", String(SLOW_REQUEST_MS));
  if (filters.query.trim()) params.set("q", filters.query.trim());
  if (filters.order !== "newest") params.set("order", filters.order);
  if (cursor) params.set("cursor", cursor);
  if (user) {
    params.set("userKey", user.userKey);
    params.set("platform", user.platform);
  }
  return params.toString();
}

/**
 * Change from the previous period, e.g. 0.25 for +25%.
 * Returns null when there is nothing to compare against (previous was 0),
 * so the UI shows "new" instead of a misleading "+∞%".
 */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return (current - previous) / previous;
}

/** 0.0234 → "2.3%", 0 → "0%", 1 → "100%". */
export function formatPercent(ratio: number): string {
  const percent = ratio * 100;
  if (percent === 0) return "0%";
  if (percent < 10) return `${percent.toFixed(1).replace(/\.0$/, "")}%`;
  return `${Math.round(percent)}%`;
}

const isRange = (value: string | null): value is SummaryRange => value !== null && (SUMMARY_RANGES as string[]).includes(value);
const isStatus = (value: string | null): value is LogStatusFilter => value !== null && value in STATUS_FILTER_LABELS;
const isOrder = (value: string | null): value is LogSortOrder => value === "newest" || value === "oldest";

/** Reads range + filters from the page URL, ignoring anything invalid (old or hand-edited links). */
export function readViewState(params: URLSearchParams): { range: SummaryRange; filters: LogsPageFilters } {
  const range = params.get("range");
  const status = params.get("status");
  const order = params.get("order");
  return {
    range: isRange(range) ? range : "24h",
    filters: {
      status: isStatus(status) ? status : null,
      slowOnly: params.get("slow") === "1",
      query: params.get("q") ?? "",
      order: isOrder(order) ? order : "newest",
    },
  };
}

/** The inverse of readViewState. Defaults are left out to keep shared links short. */
export function writeViewState(range: SummaryRange, filters: LogsPageFilters): string {
  const params = new URLSearchParams();
  if (range !== "24h") params.set("range", range);
  if (filters.status) params.set("status", filters.status);
  if (filters.slowOnly) params.set("slow", "1");
  if (filters.query.trim()) params.set("q", filters.query.trim());
  if (filters.order !== "newest") params.set("order", filters.order);
  return params.toString();
}

/**
 * Search text for a grouped endpoint path. The log search matches the real
 * URL, which has real IDs, not ":id", so we search up to the first ":id"
 * (e.g. "/users/:id/orders" → "/users/").
 */
export function searchTextFor(path: string): string {
  const idIndex = path.indexOf(":id");
  return idIndex === -1 ? path : path.slice(0, idIndex);
}
