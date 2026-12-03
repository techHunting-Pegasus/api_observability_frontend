import type { PerformanceIssue, PerformanceKind, PerformanceMetric, PerformanceTab } from "@/types";

/** Time ranges offered above the Performance charts. */
export type PerformanceRange = "24h" | "7d" | "30d";

const RANGE_HOURS: Record<PerformanceRange, number> = { "24h": 24, "7d": 7 * 24, "30d": 30 * 24 };

/** ISO from/to for a range ending now. */
export function rangeToDates(range: PerformanceRange, now: Date = new Date()): { from: string; to: string } {
  const from = new Date(now.getTime() - RANGE_HOURS[range] * 60 * 60 * 1000);
  return { from: from.toISOString(), to: now.toISOString() };
}

const METRIC_UNIT: Record<PerformanceMetric, string> = { memory: "MB", cpu: "%", battery: "%/h" };

/** "182.5 MB", "37 %", "6.5 %/h", or "—" when there is no value. */
export function formatMetric(value: number | null | undefined, metric: PerformanceMetric): string {
  if (value === null || value === undefined) return "—";
  return `${trimNumber(value)} ${METRIC_UNIT[metric]}`;
}

const KIND_LABEL: Record<PerformanceKind, string> = {
  leak: "Leak",
  memory_hotspot: "Memory hotspot",
  memory_spike: "Memory spike",
  memory_warning: "Memory warning",
  cpu_hotspot: "High CPU",
  cpu_exception: "CPU exception",
  hang: "Hang",
  battery_drain: "Battery drain",
};

/** Human name of an issue kind. */
export function kindLabel(kind: PerformanceKind): string {
  return KIND_LABEL[kind] ?? kind;
}

// The unit of `value` / `peakValue` for each kind, as the SDK sends it.
const KIND_UNIT: Record<PerformanceKind, string | null> = {
  leak: null,
  memory_hotspot: "MB",
  memory_spike: "MB",
  memory_warning: "MB",
  cpu_hotspot: "%",
  cpu_exception: "s CPU",
  hang: "ms",
  battery_drain: "%/h",
};

/** The peak value of an issue with its unit, e.g. "93 %" or "1200 ms". "—" for leaks. */
export function formatKindValue(kind: PerformanceKind, value: number | null): string {
  const unit = KIND_UNIT[kind];
  if (value === null || unit === null) return "—";
  return `${trimNumber(value)} ${unit}`;
}

const TAB_PROBLEMS: Record<PerformanceTab, string> = {
  memory: "Memory problems",
  cpu: "CPU problems",
  battery: "Battery problems",
  leaks: "Leaked screens",
};

/** Heading of a tab's issue list, e.g. "Memory problems". */
export function issueListHeading(tab: PerformanceTab): string {
  return TAB_PROBLEMS[tab];
}

const EMPTY_TITLE: Record<PerformanceTab, string> = {
  memory: "No memory problems yet.",
  cpu: "No CPU problems yet.",
  battery: "No battery problems yet.",
  leaks: "No leaked screens yet.",
};

/** "No memory problems yet." — the empty-list title of a tab. */
export function emptyIssuesTitle(tab: PerformanceTab): string {
  return EMPTY_TITLE[tab];
}

/**
 * true on the Memory tab while no memory_hotspot is listed: exact allocation
 * lines only exist when the app runs with performanceProfiling, so say so.
 */
export function needsProfilingHint(tab: PerformanceTab, issues: Pick<PerformanceIssue, "kind">[]): boolean {
  return tab === "memory" && !issues.some((issue) => issue.kind === "memory_hotspot");
}

/** "ProfileViewController.swift:12" from a full path, or null without a file. */
export function fileAndLine(file: string | null, line: number | null): string | null {
  if (!file) return null;
  const fileName = file.split("/").pop() ?? file;
  return line ? `${fileName}:${line}` : fileName;
}

/** "MyApp.ProfileViewController" -> "ProfileViewController" (the module name is noise in a table). */
export function shortClassName(className: string | null): string | null {
  if (!className) return null;
  return className.split(".").pop() ?? className;
}

function trimNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
