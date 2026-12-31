// Pure helpers for the users list and the log tabs. Kept free of React so they are easy to unit test.
import type { AppUser, AppUserType, UserLog, UserLogLevel, UserLogType } from "@/types";
import { isPlatform, type Platform } from "../platforms";
import { countryName, osText } from "./format";

/** Reserved key of the "Unknown" row: records with neither a user ID nor a device ID. */
export const UNKNOWN_USER_KEY = "__unknown__";

/** The Realtime tab keeps this many lines; older ones fall off so the page stays light. */
export const MAX_REALTIME_LOGS = 1000;

export const LOG_TYPE_LABEL: Record<UserLogType, string> = {
  console: "Console (print)",
  app: "App log",
  api: "API",
  player: "Player",
  crash: "Crash",
  performance: "Performance",
  screen: "Screen",
  system: "System",
};

export const LOG_LEVELS: UserLogLevel[] = ["debug", "info", "warning", "error"];

export interface UsersView {
  q: string;
  type: AppUserType | null;
  platform: Platform | null;
  page: number;
}

/** Users list filters from the URL. Unknown values fall back to the defaults. */
export function readUsersListView(params: URLSearchParams): UsersView {
  const type = params.get("type");
  const platform = params.get("platform");
  const page = Number(params.get("page"));
  return {
    q: (params.get("q") ?? "").slice(0, 200),
    type: type === "guest" || type === "user" ? type : null,
    platform: isPlatform(platform) ? platform : null,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** The inverse of readUsersListView. Defaults are left out to keep links short. */
export function writeUsersListView(view: UsersView): string {
  const params = new URLSearchParams();
  if (view.q.trim()) params.set("q", view.q.trim());
  if (view.type) params.set("type", view.type);
  if (view.platform) params.set("platform", view.platform);
  if (view.page > 1) params.set("page", String(view.page));
  return params.toString();
}

/** "Mumbai, Maharashtra, India", or "—" when the IP gave no location. */
export function locationText(user: Pick<AppUser, "city" | "state" | "country">): string {
  const parts = [user.city, user.state, user.country && countryName(user.country)].filter(Boolean);
  return parts.join(", ") || "—";
}

/** "iPhone15,2 · iOS 18.1 · app 2.0" */
export function deviceText(user: Pick<AppUser, "platform" | "deviceModel" | "osVersion" | "appVersion">): string {
  const parts = [user.deviceModel, osText(user.platform, user.osVersion), user.appVersion && `app ${user.appVersion}`];
  return parts.filter(Boolean).join(" · ") || "—";
}

export interface LogFilter {
  type: UserLogType | null;
  level: UserLogLevel | null;
  q: string;
}

export const NO_LOG_FILTER: LogFilter = { type: null, level: null, q: "" };

/** Filters the lines already on the page (Realtime tab). The Saved tab filters on the server. */
export function filterLogs(logs: UserLog[], filter: LogFilter): UserLog[] {
  const text = filter.q.trim().toLowerCase();
  return logs.filter(
    (log) =>
      (!filter.type || log.type === filter.type) &&
      (!filter.level || log.level === filter.level) &&
      (!text || log.message.toLowerCase().includes(text)),
  );
}

/** Puts new lines (oldest first, as the API sends them) on top of the list and drops the oldest ones. */
export function addNewLogs(current: UserLog[], newLines: UserLog[]): UserLog[] {
  return [...newLines].reverse().concat(current).slice(0, MAX_REALTIME_LOGS);
}
