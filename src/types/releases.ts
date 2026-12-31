import type { Platform } from "@/lib/platforms";

/** One archived (app version, build number), from GET /api/v1/releases/projects/:projectId. */
export interface Release {
  id: string;
  platform: Platform;
  appVersion: string;
  buildNumber: string;
  /** dSYM UUIDs of this build (uppercase). */
  buildUuids: string[];
  /** False when the project folder was not a git repo at archive time. */
  gitAvailable: boolean;
  commitHash: string | null;
  /** First line of the commit message. */
  commitMessage: string | null;
  committedAt: string | null;
  authorName: string | null;
  /** Null when "Record commit author email" is off for the project. */
  authorEmail: string | null;
  branch: string | null;
  /** Uncommitted changes at archive time: the build may differ from the commit. */
  isDirty: boolean;
  /** When Xcode made the archive (build Mac clock). */
  archivedAt: string;
  archiveCount: number;
  /** First upload of this build to the server. */
  createdAt: string;
  /** Last upload of this build to the server. */
  updatedAt: string;
  crashCount: number;
  performanceCount: number;
}

export interface ReleasePage {
  items: Release[];
  page: number;
  limit: number;
  total: number;
}

export interface ReleaseCrashIssue {
  id: string;
  title: string;
  status: string;
  reportCount: number;
}

export interface ReleaseDetail extends Release {
  crashIssueCount: number;
  performanceIssueCount: number;
  topCrashIssues: ReleaseCrashIssue[];
}
