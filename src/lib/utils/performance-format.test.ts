import { describe, expect, it } from "vitest";
import {
  emptyIssuesTitle,
  fileAndLine,
  formatKindValue,
  formatMetric,
  issueListHeading,
  kindLabel,
  needsProfilingHint,
  rangeToDates,
  shortClassName,
} from "./performance-format";

describe("performance-format", () => {
  it("names each tab's issue list and its empty state", () => {
    expect(issueListHeading("memory")).toBe("Memory problems");
    expect(issueListHeading("cpu")).toBe("CPU problems");
    expect(emptyIssuesTitle("memory")).toBe("No memory problems yet.");
    expect(emptyIssuesTitle("cpu")).toBe("No CPU problems yet.");
    expect(emptyIssuesTitle("leaks")).toBe("No leaked screens yet.");
  });

  it("shows the profiling hint on Memory until a memory_hotspot is listed", () => {
    expect(needsProfilingHint("memory", [])).toBe(true);
    expect(needsProfilingHint("memory", [{ kind: "memory_spike" }])).toBe(true);
    expect(needsProfilingHint("memory", [{ kind: "memory_spike" }, { kind: "memory_hotspot" }])).toBe(false);
    expect(needsProfilingHint("cpu", [])).toBe(false);
  });

  it("builds a range that ends now", () => {
    const now = new Date("2026-12-04T10:00:00Z");
    expect(rangeToDates("24h", now)).toEqual({ from: "2026-12-03T10:00:00.000Z", to: "2026-12-04T10:00:00.000Z" });
    expect(rangeToDates("7d", now).from).toBe("2026-11-27T10:00:00.000Z");
  });

  it("formats metric values with their unit", () => {
    expect(formatMetric(182.54, "memory")).toBe("182.5 MB");
    expect(formatMetric(37, "cpu")).toBe("37 %");
    expect(formatMetric(6.5, "battery")).toBe("6.5 %/h");
    expect(formatMetric(null, "cpu")).toBe("—");
  });

  it("formats an issue's peak value by kind", () => {
    expect(formatKindValue("cpu_hotspot", 93)).toBe("93 %");
    expect(formatKindValue("hang", 1200)).toBe("1200 ms");
    expect(formatKindValue("leak", 5)).toBe("—");
    expect(formatKindValue("memory_spike", null)).toBe("—");
    expect(kindLabel("memory_hotspot")).toBe("Memory hotspot");
  });

  it("shortens files and class names for tables", () => {
    expect(fileAndLine("/Users/me/App/ProfileViewController.swift", 12)).toBe("ProfileViewController.swift:12");
    expect(fileAndLine("/a/b.swift", null)).toBe("b.swift");
    expect(fileAndLine(null, 3)).toBeNull();
    expect(shortClassName("MyApp.ProfileViewController")).toBe("ProfileViewController");
    expect(shortClassName(null)).toBeNull();
  });
});
