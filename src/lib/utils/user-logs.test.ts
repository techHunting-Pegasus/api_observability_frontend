import { describe, expect, it } from "vitest";
import type { UserLog } from "@/types";
import {
  MAX_REALTIME_LOGS,
  NO_LOG_FILTER,
  addNewLogs,
  deviceText,
  filterLogs,
  locationText,
  readUsersListView,
  writeUsersListView,
} from "./user-logs";

const log = (id: number, extra: Partial<UserLog> = {}): UserLog => ({
  id,
  sessionId: "s1",
  seq: id,
  loggedAt: "2026-12-24T10:00:00.000Z",
  type: "console",
  level: "info",
  message: `line ${id}`,
  screen: null,
  refId: null,
  ...extra,
});

describe("users list URL state", () => {
  it("round-trips and falls back to defaults", () => {
    const view = { q: "priya@x.co", type: "guest" as const, platform: "android" as const, page: 3 };
    expect(readUsersListView(new URLSearchParams(writeUsersListView(view)))).toEqual(view);
    expect(readUsersListView(new URLSearchParams("type=admin&platform=symbian&page=-1"))).toEqual({ q: "", type: null, platform: null, page: 1 });
  });
});

describe("user texts", () => {
  it("leaves out missing parts", () => {
    expect(locationText({ city: "Mumbai", state: null, country: "IN" })).toBe("Mumbai, India");
    expect(locationText({ city: null, state: null, country: null })).toBe("—");
    expect(deviceText({ platform: "android", deviceModel: "Pixel 8", osVersion: "15", appVersion: "2.0" })).toBe("Pixel 8 · Android 15 · app 2.0");
    expect(deviceText({ platform: "ios", deviceModel: "iPhone15,2", osVersion: "18.1", appVersion: null })).toBe("iPhone15,2 · iOS 18.1");
  });
});

describe("filterLogs", () => {
  const logs = [log(1), log(2, { type: "api", level: "error", message: "GET /Cart 500" })];

  it("keeps everything without a filter", () => {
    expect(filterLogs(logs, NO_LOG_FILTER)).toEqual(logs);
  });

  it("combines type, level and text (any case)", () => {
    expect(filterLogs(logs, { type: "api", level: "error", q: " cart " }).map((l) => l.id)).toEqual([2]);
    expect(filterLogs(logs, { type: "console", level: "error", q: "" })).toEqual([]);
  });
});

describe("addNewLogs", () => {
  it("puts the newest line on top", () => {
    expect(addNewLogs([log(1)], [log(2), log(3)]).map((l) => l.id)).toEqual([3, 2, 1]);
  });

  it("keeps only the newest lines", () => {
    const many = Array.from({ length: MAX_REALTIME_LOGS }, (_, i) => log(MAX_REALTIME_LOGS - i));
    const result = addNewLogs(many, [log(MAX_REALTIME_LOGS + 1)]);
    expect(result).toHaveLength(MAX_REALTIME_LOGS);
    expect(result[0].id).toBe(MAX_REALTIME_LOGS + 1);
  });
});
