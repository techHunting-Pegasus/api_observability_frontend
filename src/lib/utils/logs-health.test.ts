import { describe, expect, it } from "vitest";
import { buildLogsPageQuery, DEFAULT_FILTERS, formatPercent, percentChange, readViewState, searchTextFor, writeViewState } from "./logs-health";

describe("buildLogsPageQuery", () => {
  it("sends only the page size for default filters", () => {
    expect(buildLogsPageQuery(DEFAULT_FILTERS, null)).toBe("limit=50");
  });

  it("maps every filter and the cursor", () => {
    const query = buildLogsPageQuery({ status: "5xx", slowOnly: true, query: "  /orders ", order: "oldest" }, "abc");
    expect(Object.fromEntries(new URLSearchParams(query))).toEqual({
      limit: "50",
      status: "5xx",
      minDurationMs: "1000",
      q: "/orders",
      order: "oldest",
      cursor: "abc",
    });
  });

  it("encodes special characters in the search text", () => {
    expect(buildLogsPageQuery({ ...DEFAULT_FILTERS, query: "a&b=c" }, null)).toBe("limit=50&q=a%26b%3Dc");
  });
});

describe("percentChange", () => {
  it("returns null when there is no previous value", () => {
    expect(percentChange(10, 0)).toBeNull();
  });

  it("returns signed ratios", () => {
    expect(percentChange(150, 100)).toBe(0.5);
    expect(percentChange(50, 100)).toBe(-0.5);
    expect(percentChange(0, 100)).toBe(-1);
  });
});

describe("formatPercent", () => {
  it.each([
    [0, "0%"],
    [0.0234, "2.3%"],
    [0.05, "5%"],
    [0.123, "12%"],
    [1, "100%"],
  ])("formats %p as %p", (input, expected) => {
    expect(formatPercent(input)).toBe(expected);
  });
});

describe("view state in the URL", () => {
  it("falls back to defaults for missing or invalid values", () => {
    expect(readViewState(new URLSearchParams("range=30d&status=3xx&order=random"))).toEqual({
      range: "24h",
      filters: DEFAULT_FILTERS,
    });
  });

  it("round-trips a full view", () => {
    const filters = { status: "failed" as const, slowOnly: true, query: "login", order: "oldest" as const };
    const params = new URLSearchParams(writeViewState("7d", filters));
    expect(readViewState(params)).toEqual({ range: "7d", filters });
  });

  it("keeps links short by leaving out defaults", () => {
    expect(writeViewState("24h", DEFAULT_FILTERS)).toBe("");
  });
});

describe("searchTextFor", () => {
  it("keeps a path without IDs as is", () => {
    expect(searchTextFor("/api/v1/profile")).toBe("/api/v1/profile");
  });

  it("cuts the path at the first :id", () => {
    expect(searchTextFor("/users/:id/orders/:id")).toBe("/users/");
  });
});
