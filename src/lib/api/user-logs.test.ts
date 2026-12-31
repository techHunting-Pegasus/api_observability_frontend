import { beforeEach, describe, expect, it, vi } from "vitest";

// Only the URL and method are checked here; no network request is made.
vi.mock("./client", () => ({ apiRequest: vi.fn().mockResolvedValue([]) }));

import { getDebugEvents, getOverview } from "./analytics";
import { apiRequest } from "./client";
import { getCrashIssues } from "./crashes";
import { getLogsPage, getLogsSummary } from "./logs";
import { getPerformanceIssue } from "./performance";
import { getAppUsers, getUserLogs, setUserDebug } from "./user-logs";

const lastUrl = () => vi.mocked(apiRequest).mock.lastCall?.[0];
const ANDROID_USER = { userKey: "u1", platform: "android" as const };
const LOG_FILTERS = { status: null, slowOnly: false, query: "", order: "newest" as const };

describe("user log calls", () => {
  beforeEach(() => vi.mocked(apiRequest).mockClear());

  it("URL-encodes the user key", async () => {
    await getUserLogs("p1", { userKey: "a@b.co/x", platform: "ios" }, { after: 0 });
    expect(lastUrl()).toBe("/api/v1/user-logs/projects/p1/users/a%40b.co%2Fx/logs?after=0&platform=ios");
  });

  it("leaves out empty filters", async () => {
    await getAppUsers("p1", { q: "", type: null, platform: null, page: 1 });
    expect(lastUrl()).toBe("/api/v1/user-logs/projects/p1/users?page=1");
  });

  it("sends the debug toggle", async () => {
    await setUserDebug("p1", ANDROID_USER, true);
    expect(apiRequest).toHaveBeenCalledWith("/api/v1/user-logs/projects/p1/users/u1/debug?platform=android", { method: "PATCH", body: { enabled: true } });
  });
});

describe("existing calls inside a user's dashboard", () => {
  it("ask only for that user's data on that platform", async () => {
    const calls = [
      () => getLogsPage("p1", ANDROID_USER, LOG_FILTERS, null),
      () => getLogsSummary("p1", ANDROID_USER, "24h"),
      () => getOverview("p1", ANDROID_USER),
      () => getDebugEvents("p1", { ...ANDROID_USER, device: "d1" }),
      () => getCrashIssues("p1", { ...ANDROID_USER, page: 1, limit: 25 }),
      () => getPerformanceIssue("p1", "i1", ANDROID_USER),
    ];
    for (const call of calls) {
      await call();
      expect(lastUrl()).toContain("userKey=u1");
      expect(lastUrl()).toContain("platform=android");
    }
  });

  it("ask for the whole project when there is no user", async () => {
    await getPerformanceIssue("p1", "i1", undefined);
    expect(lastUrl()).toBe("/api/v1/performance/projects/p1/issues/i1");
  });
});
