import { describe, expect, it } from "vitest";
import type { EventSummary } from "@/types";
import { sortEventsByLatest } from "./analytics-sort";

const event = (name: string, lastSeenAt: string, count = 1): EventSummary => ({ name, type: "custom", count, lastSeenAt });

describe("sortEventsByLatest", () => {
  it("puts the most recently seen event first, ignoring count", () => {
    const list = [event("old", "2026-12-01T10:00:00Z", 500), event("new", "2026-12-10T09:00:00Z", 1), event("mid", "2026-12-05T00:00:00Z", 50)];
    expect(sortEventsByLatest(list).map((e) => e.name)).toEqual(["new", "mid", "old"]);
  });

  it("does not change the input list", () => {
    const list = [event("a", "2026-12-01T00:00:00Z"), event("b", "2026-12-02T00:00:00Z")];
    sortEventsByLatest(list);
    expect(list.map((e) => e.name)).toEqual(["a", "b"]);
  });

  it("orders events seen at the same time by name", () => {
    const list = [event("zeta", "2026-12-01T00:00:00Z"), event("alpha", "2026-12-01T00:00:00Z")];
    expect(sortEventsByLatest(list).map((e) => e.name)).toEqual(["alpha", "zeta"]);
  });

  it("sends missing or invalid dates to the bottom", () => {
    const list = [event("bad", "not-a-date"), event("good", "2026-12-01T00:00:00Z"), event("empty", "")];
    expect(sortEventsByLatest(list).map((e) => e.name)).toEqual(["good", "bad", "empty"]);
  });

  it("returns an empty list for no events", () => {
    expect(sortEventsByLatest([])).toEqual([]);
  });
});
