import { describe, expect, it } from "vitest";
import type { PlayerLogEntry, StreamInput } from "@/types/player";
import { buildExport, buildHarExport, buildJsonExport, buildTextExport, safeInputSummary, type ExportContext } from "./export-logs";
import { MASK } from "./redact";
import { EMPTY_STREAM_INPUT } from "./stream-input";
import { makeCaps } from "./test-caps";

const drmInput: StreamInput = {
  mode: "drm",
  streamUrl: "https://cdn.test/a.m3u8?token=t",
  drm: { ...EMPTY_STREAM_INPUT.drm, system: "fairplay", licenseUrl: "https://lic.test/fp", certificateUrl: "https://lic.test/cert", headersText: "Authorization: Bearer secret\nX-Asset: 42" },
};

const entries: PlayerLogEntry[] = [
  { id: 1, time: Date.UTC(2026, 0, 1), level: "info", category: "env", message: "Browser: Chrome" },
  {
    id: 2,
    time: Date.UTC(2026, 0, 1, 0, 0, 1),
    level: "debug",
    category: "network",
    message: "← segment 200",
    network: { url: "https://cdn.test/s1.ts", requestType: "segment", method: "GET", status: 200, durationMs: 120, bytes: 5000, ok: true },
  },
];

const ctx: ExportContext = { entries, capabilities: makeCaps(), input: drmInput, droppedCount: 3, exportedAt: new Date(Date.UTC(2026, 0, 2)) };

describe("safeInputSummary", () => {
  it("masks tokens in URLs and auth headers but keeps other headers", () => {
    const summary = safeInputSummary(drmInput) as { streamUrl: string; drm: { headers: Record<string, string> } };
    expect(summary.streamUrl).toContain(`token=${MASK}`);
    expect(summary.drm.headers).toEqual({ Authorization: MASK, "X-Asset": "42" });
    expect(JSON.stringify(summary)).not.toContain("secret");
  });

  it("omits DRM settings for free streams and handles null", () => {
    expect(safeInputSummary({ ...drmInput, mode: "free" })).not.toHaveProperty("drm");
    expect(safeInputSummary(null)).toBeNull();
  });
});

describe("exports", () => {
  it("JSON includes environment, stream, dropped count and entries", () => {
    const body = JSON.parse(buildJsonExport(ctx));
    expect(body.environment.browser.name).toBe("Chrome");
    expect(body.droppedEntries).toBe(3);
    expect(body.entries).toHaveLength(2);
    expect(buildJsonExport(ctx)).not.toContain("secret");
  });

  it("TXT has a header and one line per entry", () => {
    const text = buildTextExport(ctx);
    expect(text).toContain("Browser: Chrome 131 (Blink, macOS)");
    expect(text).toContain("3 older entries were dropped");
    expect(text).toContain("2026-01-01T00:00:00.000Z INFO  [env] Browser: Chrome");
  });

  it("HAR has only network entries with timing and size", () => {
    const har = JSON.parse(buildHarExport(ctx));
    expect(har.log.version).toBe("1.2");
    expect(har.log.entries).toHaveLength(1);
    expect(har.log.entries[0]).toMatchObject({ time: 120, request: { url: "https://cdn.test/s1.ts", method: "GET" }, response: { status: 200, content: { size: 5000 } } });
    expect(har.log.entries[0].startedDateTime).toBe("2026-01-01T00:00:00.880Z");
  });

  it("buildExport picks the file type", () => {
    expect(buildExport("json", ctx).extension).toBe("json");
    expect(buildExport("txt", ctx).mimeType).toBe("text/plain");
    expect(buildExport("har", ctx).extension).toBe("har");
  });
});
