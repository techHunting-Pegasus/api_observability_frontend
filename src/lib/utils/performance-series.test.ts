import { describe, expect, it } from "vitest";
import { fillSeries } from "./performance-series";

describe("fillSeries", () => {
  it("adds empty hours between the hours that have samples", () => {
    const points = fillSeries({
      from: "2026-12-04T07:30:00.000Z",
      to: "2026-12-04T10:30:00.000Z",
      bucket: "hour",
      series: [{ bucket: "2026-12-04T09:00:00.000Z", avg: 120, p95: 140, max: 150, samples: 60 }],
    });
    expect(points.map((point) => new Date(point.time).toISOString())).toEqual([
      "2026-12-04T07:00:00.000Z",
      "2026-12-04T08:00:00.000Z",
      "2026-12-04T09:00:00.000Z",
      "2026-12-04T10:00:00.000Z",
    ]);
    expect(points[2].stats).toEqual({ avg: 120, p95: 140, max: 150, samples: 60 });
    expect(points[0].stats).toBeNull();
  });

  it("uses whole UTC days for long ranges", () => {
    const points = fillSeries({ from: "2026-11-27T10:00:00.000Z", to: "2026-12-04T10:00:00.000Z", bucket: "day", series: [] });
    expect(points).toHaveLength(8);
    expect(new Date(points[0].time).toISOString()).toBe("2026-11-27T00:00:00.000Z");
  });
});
