import type { Platform } from "@/lib/platforms";

export interface User {
  id: string;
  email: string;
  createdAt: string;
}

export interface AuthResponse {
  success: boolean;
  user: User;
  accessToken: string;
}

/** One platform (iOS, Android) of a project. Each has its own API key. */
export interface ProjectApp {
  id: string;
  platform: Platform;
  /** iOS bundle ID or Android package name. */
  appIdentifier: string;
  /** Last time this app sent anything, null = never. Updated at most every few minutes. */
  lastDataAt: string | null;
  createdAt: string;
}

export interface AddProjectAppResponse {
  success: boolean;
  app: ProjectApp;
  apiKey: string;
}

export interface Project {
  id: string;
  name: string;
  /** Bundle ID of the iOS app, null when the project has none. */
  bundleId: string | null;
  apps: Pick<ProjectApp, "platform" | "appIdentifier" | "lastDataAt">[];
  /** Returned by GET /projects/:id (not the list): accept source from upload-source.sh. */
  sourceUploadEnabled?: boolean;
  /** Returned by GET /projects/:id: show "Explain and suggest a fix". */
  aiFixEnabled?: boolean;
  /** Returned by GET /projects/:id: keep the commit author's email on releases. */
  releaseAuthorEmailEnabled?: boolean;
  createdAt: string;
  updatedAt: string;
  members?: Array<{ role: ProjectRole }>;
}

export type ProjectRole = "OWNER" | "APP_MANAGER";

export interface ProjectMember {
  id: string;
  userId: string;
  role: ProjectRole;
  createdAt: string;
  user: {
    id: string;
    email: string;
  };
}

export interface AddProjectMemberResponse {
  success: boolean;
  message: string;
  member: Omit<ProjectMember, "userId">;
}

export interface UpdateProjectMemberRoleResponse {
  success: boolean;
  message: string;
  newOwnerId?: string;
}

export interface ProjectApiKeyResponse {
  success: boolean;
  message: string;
  project: Pick<Project, "id" | "name" | "bundleId">;
  apiKey: string;
}

export interface GetProjectApiKeyResponse {
  success: boolean;
  project: Pick<Project, "id" | "name" | "bundleId">;
  apiKey: string;
}

export interface ProjectMemberActionResponse {
  success: boolean;
  message: string;
}

export interface CreateProjectInput {
  name: string;
}

export interface CreateProjectResponse {
  success: boolean;
  project: Pick<Project, "id" | "name" | "bundleId" | "apps" | "createdAt">;
}

export interface DeleteProjectResponse {
  success: boolean;
  message: string;
  projectId: string;
  projectName: string;
}

export interface DeleteLogResponse {
  success: boolean;
  message: string;
  requestId: string;
}

export interface ApiRequestLog {
  id: string;
  appUserId: string | null;
  appUserEmail: string | null;
  logintype: string | null;
  deviceId: string | null;
  projectId: string;
  requestId: string;
  url: string;
  method: string;
  requestHeaders: Record<string, unknown> | null;
  requestBody: string | null;
  responseStatus: number | null;
  responseHeaders: Record<string, unknown> | null;
  responseBody: string | null;
  error: string | null;
  startedAt: string;
  completedAt: string | null;
  durationMs: number;
  appVersion: string;
  iosVersion: string;
  deviceModel: string;
  networkType: string | null;
  timezone: string;
  country: string | null;
  clientIp: string | null;
  createdAt: string;
  bundleId: string;
}

// MARK: - API Health (logs summary + paged logs)

export type SummaryRange = "1h" | "24h" | "7d";
export type LogStatusFilter = "2xx" | "4xx" | "5xx" | "failed";
export type LogSortOrder = "newest" | "oldest";

export interface LogsTotals {
  requests: number;
  /** Status 400+ or no response at all. */
  errors: number;
  /** No HTTP response: offline, timeout or cancelled. */
  networkFailures: number;
  /** 0..1 */
  errorRate: number;
  p50Ms: number;
  p95Ms: number;
}

export interface LogsTimelineBucket {
  /** ISO start time of the bucket. */
  bucket: string;
  ok: number;
  errors: number;
}

export interface EndpointStats {
  method: string;
  /** Grouped path, IDs replaced by ":id". */
  path: string;
  requests: number;
  errors: number;
  p95Ms: number;
}

export interface LogsSummary {
  range: SummaryRange;
  from: string;
  to: string;
  bucketMs: number;
  /** True when the project had more logs than the backend reads for one summary. */
  truncated: boolean;
  totals: LogsTotals;
  previous: LogsTotals;
  timeline: LogsTimelineBucket[];
  topEndpoints: EndpointStats[];
}

export interface LogsPageFilters {
  status: LogStatusFilter | null;
  slowOnly: boolean;
  query: string;
  order: LogSortOrder;
}

export interface LogsPage {
  items: ApiRequestLog[];
  nextCursor: string | null;
}

export interface DeleteLogsBatchResponse {
  success: boolean;
  deleted: number;
  requestIds: string[];
  notFound: string[];
}

export * from "./analytics";
export * from "./crashes";
export * from "./performance";
export * from "./source";
export * from "./releases";
export * from "./player-observer";
export * from "./user-logs";
