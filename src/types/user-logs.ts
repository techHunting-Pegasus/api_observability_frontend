import type { Platform } from "@/lib/platforms";

/** One person using the app: a logged-in user, or a guest known only by device ID. */
export interface AppUser {
  platform: Platform;
  /** The app's own user ID, or the device (install) ID for a guest. */
  userKey: string;
  userId: string | null;
  installId: string | null;
  isGuest: boolean;
  email: string | null;
  lastIp: string | null;
  /** Two letters, e.g. "IN". Country, state and city are looked up from the IP, so they are approximate. */
  country: string | null;
  state: string | null;
  city: string | null;
  deviceModel: string | null;
  osVersion: string | null;
  appVersion: string | null;
  debugEnabled: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
  /** Only from GET one user: other platforms where the same user ID exists. */
  otherPlatforms?: Platform[];
}

export type AppUserType = "guest" | "user";

export interface AppUsersPage {
  items: AppUser[];
  page: number;
  pageSize: number;
  total: number;
  /** Platforms with old records that have neither a user ID nor a device ID. */
  unknownPlatforms: Platform[];
}

export type UserLogType = "console" | "app" | "api" | "player" | "crash" | "performance" | "screen" | "system";
export type UserLogLevel = "debug" | "info" | "warning" | "error";

/** One log line of a user. */
export interface UserLog {
  /** Grows with every saved line: "newer than this one" is `id > n`. */
  id: number;
  sessionId: string;
  seq: number;
  loggedAt: string;
  type: UserLogType;
  level: UserLogLevel;
  message: string;
  screen: string | null;
  /** For type "api": the request ID of the full API log. */
  refId: string | null;
}

export interface UserLogsPage {
  items: UserLog[];
  /** Pass as `before` to get the next older page; null on the last page. */
  nextBefore: number | null;
}
