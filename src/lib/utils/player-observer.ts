// Pure helpers for the Player Observer tab: URL state, labels and formats.
// Kept free of React so they are easy to unit test.
import type { PlaybackStatus, PlayerError, PlayerEvent, PlayerPlayback, PlayerRange, PlayerUserType } from "@/types";

const RANGES: PlayerRange[] = ["24h", "7d", "30d"];
const STATUSES: PlaybackStatus[] = ["green", "yellow", "red"];
const USER_TYPES: PlayerUserType[] = ["guest", "user"];

export interface PlayerUsersView {
  range: PlayerRange;
  q: string;
  status: PlaybackStatus | null;
  type: PlayerUserType | null;
  page: number;
}

export interface PlayerPlaybacksView {
  range: PlayerRange;
  status: PlaybackStatus | null;
}

function pick<T extends string>(value: string | null, allowed: T[]): T | null {
  return allowed.includes(value as T) ? (value as T) : null;
}

/** Users list filters from the URL. Unknown values fall back to the defaults. */
export function readUsersView(params: URLSearchParams): PlayerUsersView {
  const page = Number(params.get("page"));
  return {
    range: pick(params.get("range"), RANGES) ?? "7d",
    q: (params.get("q") ?? "").slice(0, 200),
    status: pick(params.get("status"), STATUSES),
    type: pick(params.get("type"), USER_TYPES),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** The inverse of readUsersView. Defaults are left out to keep shared links short. */
export function writeUsersView(view: PlayerUsersView): string {
  const params = new URLSearchParams();
  if (view.range !== "7d") params.set("range", view.range);
  if (view.q.trim()) params.set("q", view.q.trim());
  if (view.status) params.set("status", view.status);
  if (view.type) params.set("type", view.type);
  if (view.page > 1) params.set("page", String(view.page));
  return params.toString();
}

/** One user's playback filters from the URL. */
export function readPlaybacksView(params: URLSearchParams): PlayerPlaybacksView {
  return { range: pick(params.get("range"), RANGES) ?? "7d", status: pick(params.get("status"), STATUSES) };
}

export function writePlaybacksView(view: PlayerPlaybacksView): string {
  const params = new URLSearchParams();
  if (view.range !== "7d") params.set("range", view.range);
  if (view.status) params.set("status", view.status);
  return params.toString();
}

/** Text label for each colour, so the meaning never depends on colour alone. */
export const STATUS_LABEL: Record<PlaybackStatus, string> = {
  green: "Normal",
  yellow: "Long buffering",
  red: "Player error",
};

/** "Guest · 3F2A…E01" for a device ID, the user ID as it is otherwise. */
export function userLabel(userKey: string, isGuest: boolean): string {
  if (!isGuest) return userKey;
  const short = userKey.length > 10 ? `${userKey.slice(0, 4)}…${userKey.slice(-3)}` : userKey;
  return `Guest · ${short}`;
}

/** "45 s", "23 min 10 s", "1 h 2 min". */
export function formatWatchTime(ms: number): string {
  const totalSeconds = Math.round(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours} h ${minutes} min`;
  if (minutes > 0) return `${minutes} min ${seconds} s`;
  return `${seconds} s`;
}

/** "1.8 s", "12.5 s", "0.4 s". */
export function formatSeconds(ms: number | null): string {
  if (ms === null) return "—";
  return `${(ms / 1000).toFixed(1)} s`;
}

/** Position in the video: "0:05", "12:04", "1:02:09". */
export function formatOffset(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

const EVENT_LABEL: Record<PlayerEvent["type"], string> = {
  start: "Started",
  first_frame: "First frame shown",
  play: "Playing",
  pause: "Paused",
  seek: "Seeked",
  buffer: "Buffering",
  seek_wait: "Loading after seek",
  warning: "Warning (recovered)",
  error: "Error",
  end: "Ended",
};

/** "Buffering · 6.1 s" */
export function eventLabel(event: PlayerEvent): string {
  const label = EVENT_LABEL[event.type] ?? event.type;
  return event.durationMs !== undefined ? `${label} · ${formatSeconds(event.durationMs)}` : label;
}

/** Colour of a timeline line: the error is red, the longest buffer of a yellow playback is yellow. */
export function eventTone(event: PlayerEvent, playback: Pick<PlayerPlayback, "status" | "longestBufferMs">): "red" | "yellow" | "muted" | null {
  if (event.type === "error") return "red";
  if (event.type === "warning") return "muted";
  const isLongestBuffer = event.type === "buffer" && event.durationMs === playback.longestBufferMs;
  return isLongestBuffer && playback.status === "yellow" ? "yellow" : null;
}

const END_REASON: Record<string, string> = {
  ended: "Played to the end",
  replaced: "Another video started",
  closed: "Player closed",
  app_backgrounded: "App went to background",
  app_killed: "App was closed or crashed",
  error: "Stopped by an error",
};

export function endReasonLabel(reason: string): string {
  return END_REASON[reason] ?? "Unknown";
}

/** Every raw value of the error, one per line, for the copy button and bug tickets. */
export function rawErrorText(error: PlayerError): string {
  const lines = [
    error.domain && `Domain: ${error.domain}`,
    error.code !== null && `Code: ${error.code}`,
    error.message && `Message: ${error.message}`,
    error.underlyingDomain && `Underlying: ${error.underlyingDomain} ${error.underlyingCode ?? ""}`.trim(),
    error.underlyingMessage && `Underlying message: ${error.underlyingMessage}`,
    error.httpStatus !== null && `HTTP status: ${error.httpStatus}`,
    error.uri && `URI: ${error.uri}`,
    error.comment && `Error log: ${error.comment}`,
    error.count > 1 && `Happened ${error.count} times`,
  ];
  return lines.filter(Boolean).join("\n");
}

/**
 * Links to the Logs tab for the API calls around a playback (user's licence,
 * content or token requests). AVPlayer's own video requests are not in Logs.
 */
export function relatedLogLinks(projectId: string, playback: Pick<PlayerPlayback, "userId" | "contentId">) {
  // The Logs tab is the project home page.
  const logsUrl = (q: string) => `/projects/${projectId}?${new URLSearchParams({ range: "7d", q }).toString()}`;
  const links: { label: string; href: string }[] = [];
  if (playback.userId) links.push({ label: "API calls of this user", href: logsUrl(playback.userId) });
  if (playback.contentId) links.push({ label: "API calls for this content", href: logsUrl(playback.contentId) });
  return links;
}
