import type { LogCategory, LogLevel, PlayerLogEntry } from "@/types/player";

export type LevelFilter = "all" | "info" | "warn" | "error";

const RANK: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };
const MIN_RANK: Record<LevelFilter, number> = { all: 0, info: 1, warn: 2, error: 3 };

/** The console only renders this many rows; the export always has everything. */
export const MAX_VISIBLE_ROWS = 1000;

export interface ConsoleFilter {
  level: LevelFilter;
  category: LogCategory | "all";
  search: string;
}

/** Filters entries for the console and keeps only the newest MAX_VISIBLE_ROWS. */
export function filterEntries(entries: PlayerLogEntry[], filter: ConsoleFilter): { rows: PlayerLogEntry[]; matched: number } {
  const search = filter.search.trim().toLowerCase();
  const matching = entries.filter(
    (entry) =>
      RANK[entry.level] >= MIN_RANK[filter.level] &&
      (filter.category === "all" || entry.category === filter.category) &&
      (!search || entry.message.toLowerCase().includes(search)),
  );
  return { rows: matching.slice(-MAX_VISIBLE_ROWS), matched: matching.length };
}

export function countByLevel(entries: PlayerLogEntry[]): Record<LogLevel, number> {
  const counts: Record<LogLevel, number> = { debug: 0, info: 0, warn: 0, error: 0 };
  for (const entry of entries) counts[entry.level]++;
  return counts;
}
