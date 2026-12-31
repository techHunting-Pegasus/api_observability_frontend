import type { Platform } from "@/lib/platforms";
// Player Observer: video playbacks per user (backend /api/v1/player/...).

export type PlayerRange = "24h" | "7d" | "30d";
export type PlaybackStatus = "green" | "yellow" | "red";
export type PlayerUserType = "guest" | "user";

export interface PlayerTopError {
  title: string;
  playbacks: number;
  users: number;
}

export interface PlayerTopContent {
  /** contentId, or the URL when the app did not set a content ID. */
  contentKey: string;
  contentId: string | null;
  title: string | null;
  playbacks: number;
  red: number;
  yellow: number;
}

export interface PlayerSummary {
  range: PlayerRange;
  playbacks: number;
  users: number;
  red: number;
  yellow: number;
  topErrors: PlayerTopError[];
  topContents: PlayerTopContent[];
}

export interface PlayerUser {
  /** The app's user ID, or the device ID for a guest. */
  userKey: string;
  platform: Platform;
  isGuest: boolean;
  playbacks: number;
  green: number;
  yellow: number;
  red: number;
  worstStatus: PlaybackStatus;
  lastPlayedAt: string;
  deviceModel: string | null;
  osVersion: string | null;
  appVersion: string | null;
}

export interface PlayerUsersPage {
  items: PlayerUser[];
  page: number;
  pageSize: number;
  total: number;
}

/** The player's own error, as AVPlayer reported it. */
export interface PlayerError {
  domain: string | null;
  code: number | null;
  message: string | null;
  underlyingDomain: string | null;
  underlyingCode: number | null;
  underlyingMessage: string | null;
  httpStatus: number | null;
  uri: string | null;
  comment: string | null;
  count: number;
}

export interface PlayerErrorExplanation {
  title: string;
  meaning: string;
  check: string;
  source: "http" | "underlying" | "error" | "unknown";
  known: boolean;
}

export type PlayerEventType =
  | "start" | "first_frame" | "play" | "pause" | "seek" | "buffer" | "seek_wait" | "warning" | "error" | "end";

export interface PlayerEvent {
  type: PlayerEventType;
  /** Milliseconds since the playback started. */
  atMs: number;
  durationMs?: number;
  detail?: string;
}

export interface PlayerPlayback {
  id: string;
  platform: Platform;
  playbackId: string;
  userKey: string;
  userId: string | null;
  deviceId: string;
  isGuest: boolean;
  contentId: string | null;
  title: string | null;
  url: string;
  screen: string | null;
  status: PlaybackStatus;
  startedAt: string;
  endedAt: string;
  watchMs: number;
  startupMs: number | null;
  bufferCount: number;
  bufferTotalMs: number;
  longestBufferMs: number;
  error: PlayerError | null;
  endReason: string;
  appVersion: string | null;
  osVersion: string | null;
  deviceModel: string | null;
  networkType: string | null;
  sdkVersion: string | null;
}

/** A row of one user's playback list (no timeline). */
export interface PlayerPlaybackRow extends PlayerPlayback {
  errorTitle: string | null;
}

export interface PlayerPlaybacksPage {
  items: PlayerPlaybackRow[];
  nextCursor: string | null;
}

/** One playback with its timeline and readable error. */
export interface PlayerPlaybackDetail extends PlayerPlayback {
  events: PlayerEvent[];
  explanation: PlayerErrorExplanation | null;
}

/** Answer of both Player Observer delete routes. */
export interface PlayerDeleteResponse {
  deleted: number;
}
