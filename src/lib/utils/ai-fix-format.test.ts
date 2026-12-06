import { describe, expect, it } from "vitest";
import { confidenceLabel, minutesUntilRefresh } from "./ai-fix-format";

describe("ai-fix-format", () => {
  it("labels confidence", () => {
    expect(confidenceLabel("high")).toBe("High confidence");
    expect(confidenceLabel("low")).toBe("Low confidence");
  });

  it("counts whole minutes until Ask again, 0 once allowed", () => {
    const now = Date.parse("2026-12-03T10:00:00Z");
    expect(minutesUntilRefresh("2026-12-03T10:09:30Z", now)).toBe(10);
    expect(minutesUntilRefresh("2026-12-03T10:00:01Z", now)).toBe(1);
    expect(minutesUntilRefresh("2026-12-03T09:59:00Z", now)).toBe(0);
  });
});
