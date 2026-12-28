import { describe, expect, it } from "vitest";
import {
  endReasonLabel,
  eventLabel,
  eventTone,
  formatOffset,
  formatSeconds,
  formatWatchTime,
  rawErrorText,
  readPlaybacksView,
  readUsersView,
  relatedLogLinks,
  userLabel,
  writePlaybacksView,
  writeUsersView,
} from "./player-observer";

describe("users view URL state", () => {
  it("reads defaults from an empty URL", () => {
    expect(readUsersView(new URLSearchParams())).toEqual({ range: "7d", q: "", status: null, type: null, page: 1 });
  });

  it("round-trips every filter", () => {
    const view = { range: "24h" as const, q: "movie 123", status: "red" as const, type: "guest" as const, page: 3 };
    expect(readUsersView(new URLSearchParams(writeUsersView(view)))).toEqual(view);
  });

  it("ignores bad values and leaves defaults out of the link", () => {
    expect(readUsersView(new URLSearchParams("range=1y&status=blue&type=x&page=-2"))).toEqual(
      { range: "7d", q: "", status: null, type: null, page: 1 },
    );
    expect(writeUsersView({ range: "7d", q: "  ", status: null, type: null, page: 1 })).toBe("");
  });
});

describe("playbacks view URL state", () => {
  it("round-trips range and status", () => {
    expect(readPlaybacksView(new URLSearchParams(writePlaybacksView({ range: "30d", status: "yellow" }))))
      .toEqual({ range: "30d", status: "yellow" });
    expect(writePlaybacksView({ range: "7d", status: null })).toBe("");
  });
});

describe("formats", () => {
  it("shortens a guest device ID and keeps a user ID", () => {
    expect(userLabel("3F2A91C0-1111-4C6D-8E7F-9A0B1C2D3E01", true)).toBe("Guest · 3F2A…E01");
    expect(userLabel("user_8841", false)).toBe("user_8841");
  });

  it("formats watch time, seconds and video positions", () => {
    expect(formatWatchTime(45_000)).toBe("45 s");
    expect(formatWatchTime(1_390_000)).toBe("23 min 10 s");
    expect(formatWatchTime(3_720_000)).toBe("1 h 2 min");
    expect(formatSeconds(12_480)).toBe("12.5 s");
    expect(formatSeconds(null)).toBe("—");
    expect(formatOffset(5_000)).toBe("0:05");
    expect(formatOffset(724_000)).toBe("12:04");
    expect(formatOffset(3_729_000)).toBe("1:02:09");
  });

  it("labels events and end reasons", () => {
    expect(eventLabel({ type: "buffer", atMs: 0, durationMs: 6_100 })).toBe("Buffering · 6.1 s");
    expect(eventLabel({ type: "first_frame", atMs: 0 })).toBe("First frame shown");
    expect(endReasonLabel("app_killed")).toBe("App was closed or crashed");
    expect(endReasonLabel("weird")).toBe("Unknown");
  });
});

describe("eventTone", () => {
  const yellow = { status: "yellow" as const, longestBufferMs: 6_100 };

  it("marks the error red and the longest buffer of a yellow playback yellow", () => {
    expect(eventTone({ type: "error", atMs: 1 }, yellow)).toBe("red");
    expect(eventTone({ type: "buffer", atMs: 1, durationMs: 6_100 }, yellow)).toBe("yellow");
    expect(eventTone({ type: "buffer", atMs: 1, durationMs: 900 }, yellow)).toBeNull();
    expect(eventTone({ type: "buffer", atMs: 1, durationMs: 6_100 }, { ...yellow, status: "green" })).toBeNull();
    expect(eventTone({ type: "warning", atMs: 1 }, yellow)).toBe("muted");
  });
});

describe("rawErrorText", () => {
  it("lists only the values that exist", () => {
    expect(rawErrorText({
      domain: "AVFoundationErrorDomain", code: -11800, message: "Cannot open",
      underlyingDomain: "CoreMediaErrorDomain", underlyingCode: -12938, underlyingMessage: null,
      httpStatus: 404, uri: null, comment: null, count: 3,
    })).toBe([
      "Domain: AVFoundationErrorDomain", "Code: -11800", "Message: Cannot open",
      "Underlying: CoreMediaErrorDomain -12938", "HTTP status: 404", "Happened 3 times",
    ].join("\n"));
  });
});

describe("relatedLogLinks", () => {
  it("links to Logs searches for the user and the content", () => {
    expect(relatedLogLinks("/projects/p1/users/u1", { userId: "user 1", contentId: "movie_123" })).toEqual([
      { label: "API calls of this user", href: "/projects/p1/users/u1?range=7d&q=user+1" },
      { label: "API calls for this content", href: "/projects/p1/users/u1?range=7d&q=movie_123" },
    ]);
    expect(relatedLogLinks("/projects/p1/users/u1", { userId: null, contentId: null })).toEqual([]);
  });
});
