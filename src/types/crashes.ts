import type { Platform } from "@/lib/platforms";

/** Types for the crash reporting API (backend src/crashes and src/symbols). */

export type CrashIssueStatus = "open" | "resolved";

/** "received" = not processed yet; "pending_symbols" = waiting for a dSYM (iOS) or mapping file (Android). */
export type SymbolicationStatus = "received" | "symbolicated" | "pending_symbols" | "failed";

/** One group of identical crashes. */
export interface CrashIssue {
  id: string;
  platform: Platform;
  title: string;
  subtitle: string | null;
  status: CrashIssueStatus;
  eventCount: number;
  affectedUsers: number;
  firstSeenAt: string;
  lastSeenAt: string;
  lastAppVersion: string | null;
}

export interface CrashIssuePage {
  items: CrashIssue[];
  page: number;
  limit: number;
  total: number;
}

/** One line of a crashed thread's stack. function/file/line are null until symbolicated. */
export interface CrashFrame {
  address: string;
  imageName: string | null;
  imageUuid: string | null;
  offset: string | null;
  inApp: boolean;
  function: string | null;
  file: string | null;
  line: number | null;
}

/** One crash as it happened on one device. */
export interface CrashReport {
  id: string;
  platform: Platform;
  crashId: string;
  occurredAt: string;
  crashType: "signal" | "exception" | "jvm";
  signal: string | null;
  exceptionName: string | null;
  reason: string | null;
  appVersion: string | null;
  buildNumber: string | null;
  osVersion: string | null;
  deviceModel: string | null;
  userId: string | null;
  frames: CrashFrame[] | null;
  symbolicationStatus: SymbolicationStatus;
  /** dSYM UUIDs, or for Android the mapping ID or build ("1.4 (12)"). */
  missingUuids: string[];
  /** Android: the whole stack as text, with all its causes. */
  readableStack?: string | null;
}

export interface BreakdownValue {
  value: string;
  count: number;
}

export interface CrashIssueDetail {
  issue: CrashIssue;
  reports: CrashReport[];
  breakdown: {
    appVersions: BreakdownValue[];
    osVersions: BreakdownValue[];
    devices: BreakdownValue[];
  };
}

/** An uploaded dSYM (one row per architecture). */
export interface DsymFile {
  id: string;
  uuid: string;
  arch: string;
  binaryName: string;
  sizeBytes: number;
  uploadedAt: string;
}

/** An uploaded mapping.txt of an Android build. */
export interface MappingFile {
  id: string;
  mapId: string;
  /** "1.4 (12)" */
  buildKey: string;
  sizeBytes: number;
  uploadedAt: string;
}

export type DsymPage = SymbolFilePage<DsymFile>;
export type MappingPage = SymbolFilePage<MappingFile>;

export interface SymbolFilePage<File> {
  items: File[];
  page: number;
  limit: number;
  total: number;
}
