/** Types for the performance monitoring API (backend src/performance). */
import type { BreakdownValue, CrashFrame, SymbolicationStatus } from "./crashes";
import type { Platform } from "@/lib/platforms";

/** The four tabs of the Performance page. */
export type PerformanceTab = "memory" | "cpu" | "battery" | "leaks";

/** Tabs that have a chart (samples). Leaks only have issues. */
export type PerformanceMetric = "memory" | "cpu" | "battery";

export type PerformanceKind =
  | "leak"
  | "memory_hotspot"
  | "memory_spike"
  | "memory_warning"
  | "cpu_hotspot"
  | "cpu_exception"
  | "hang"
  | "battery_drain";

export type PerformanceIssueStatus = "open" | "resolved";

/** avg / p95 / max of one metric over a group of samples. Null when no sample had a value. */
export interface MetricStats {
  avg: number | null;
  p95: number | null;
  max: number | null;
  samples: number;
}

export interface PerformanceSummary {
  metric: PerformanceMetric;
  from: string;
  to: string;
  bucket: "hour" | "day";
  totals: MetricStats & { devices: number };
  series: Array<MetricStats & { bucket: string }>;
  /** Heaviest screens first (highest average). */
  screens: Array<MetricStats & { screen: string }>;
  /** Only for the battery metric. */
  battery: {
    /** 0..1 share of samples taken in Low Power Mode. */
    lowPowerShare: number;
    thermal: Array<{ state: string; samples: number }>;
  } | null;
}

/** One group of the same problem, with where it is in the code. */
export interface PerformanceIssue {
  id: string;
  platform: Platform;
  kind: PerformanceKind;
  title: string;
  subtitle: string | null;
  className: string | null;
  screen: string | null;
  functionName: string | null;
  file: string | null;
  line: number | null;
  status: PerformanceIssueStatus;
  eventCount: number;
  /** Highest value seen; unit depends on kind (see kindUnit). */
  peakValue: number | null;
  firstSeenAt: string;
  lastSeenAt: string;
  lastAppVersion: string | null;
}

export interface PerformanceIssuePage {
  items: PerformanceIssue[];
  page: number;
  limit: number;
  total: number;
}

/** { function, file, line } of one exact address (e.g. where a leaked class is written). */
export interface CodeLocation {
  function: string | null;
  file: string | null;
  line: number | null;
}

/** One problem as it happened on one device. */
export interface PerformanceReport {
  id: string;
  platform: Platform;
  reportId: string;
  kind: PerformanceKind;
  occurredAt: string;
  className: string | null;
  screen: string | null;
  value: number | null;
  metrics: Record<string, number | string | boolean>;
  appVersion: string | null;
  buildNumber: string | null;
  osVersion: string | null;
  deviceModel: string | null;
  frames: CrashFrame[] | null;
  definition: CodeLocation | null;
  symbolicationStatus: SymbolicationStatus;
  missingUuids: string[];
}

export interface PerformanceIssueDetail {
  issue: PerformanceIssue;
  reports: PerformanceReport[];
  breakdown: {
    appVersions: BreakdownValue[];
    devices: BreakdownValue[];
    screens: BreakdownValue[];
  };
}
