import { describe, expect, it } from "vitest";
import type { PlayerLogEntry, StreamInput } from "@/types/player";
import { drmSupportFromProbe } from "./capabilities";
import { countByLevel, filterEntries, MAX_VISIBLE_ROWS } from "./console-filter";
import { buildDrmConfig, bytesToBase64, wrapFairPlaySpc } from "./drm-config";
import { EMPTY_METRICS, toMetrics } from "./metrics";
import { MAX_PRESETS, parsePresets, upsertPreset } from "./presets";
import { describeTrack } from "./shaka-engine";
import { EMPTY_STREAM_INPUT } from "./stream-input";

const drm = { ...EMPTY_STREAM_INPUT.drm, licenseUrl: " https://lic.test ", certificateUrl: "https://lic.test/cert" };

describe("buildDrmConfig", () => {
  it("sets one key system when chosen", () => {
    expect(buildDrmConfig({ ...drm, system: "widevine", certificateUrl: "" })).toEqual({ servers: { "com.widevine.alpha": "https://lic.test" }, advanced: {} });
  });

  it("auto sets every key system and the certificate", () => {
    const config = buildDrmConfig({ ...drm, system: "auto" });
    expect(Object.keys(config.servers).sort()).toEqual(["com.apple.fps", "com.microsoft.playready", "com.widevine.alpha"]);
    expect(config.advanced["com.apple.fps"]).toEqual({ serverCertificateUri: "https://lic.test/cert" });
  });
});

describe("FairPlay SPC wrapping", () => {
  const spc = new Uint8Array([1, 2, 250]);
  it("base64-encodes bytes", () => expect(bytesToBase64(spc)).toBe("AQL6"));
  it("leaves raw SPC untouched", () => expect(wrapFairPlaySpc(spc, "raw")).toBeNull());
  it("builds spc= form and JSON bodies", () => {
    const form = wrapFairPlaySpc(spc, "spc-form")!;
    expect(new TextDecoder().decode(form.body)).toBe("spc=AQL6");
    expect(form.contentType).toBe("application/x-www-form-urlencoded");
    const json = wrapFairPlaySpc(spc, "json")!;
    expect(JSON.parse(new TextDecoder().decode(json.body))).toEqual({ spc: "AQL6" });
  });
});

describe("drmSupportFromProbe", () => {
  it("maps Shaka's probe, null meaning unsupported", () => {
    expect(drmSupportFromProbe({ "com.widevine.alpha": {}, "com.apple.fps": null })).toEqual({ widevine: "yes", playready: "no", fairplay: "no", clearkey: "no" });
    expect(drmSupportFromProbe(null).widevine).toBe("unknown");
  });
});

describe("toMetrics", () => {
  it("converts bits to kbps and builds the resolution", () => {
    const metrics = toMetrics(
      { streamBandwidth: 2_400_000, estimatedBandwidth: 9_000_000, width: 1280, height: 720, droppedFrames: 3, bufferingTime: 1.5 },
      { startupMs: 800, rebufferCount: 1, variantSwitches: 2 },
    );
    expect(metrics).toEqual({ startupMs: 800, rebufferCount: 1, rebufferSeconds: 1.5, bitrateKbps: 2400, resolution: "1280×720", estimatedBandwidthKbps: 9000, droppedFrames: 3, variantSwitches: 2 });
  });

  it("shows unknown values (NaN) as empty", () => {
    const metrics = toMetrics({ streamBandwidth: NaN, estimatedBandwidth: NaN, width: NaN, height: NaN, droppedFrames: NaN, bufferingTime: NaN }, { startupMs: null, rebufferCount: 0, variantSwitches: 0 });
    expect(metrics).toEqual(EMPTY_METRICS);
  });
});

describe("presets", () => {
  const input: StreamInput = { ...EMPTY_STREAM_INPUT, streamUrl: "https://x.test/a.m3u8" };
  const now = new Date(Date.UTC(2026, 0, 1));

  it("skips corrupt storage instead of throwing", () => {
    expect(parsePresets(null)).toEqual([]);
    expect(parsePresets("{oops")).toEqual([]);
    expect(parsePresets(JSON.stringify([{ id: 1 }, { id: "a", name: "ok", savedAt: "t", input }]))).toHaveLength(1);
  });

  it("replaces a preset with the same name and puts it first", () => {
    let list = upsertPreset([], "Prod", input, now, "1");
    list = upsertPreset(list, "Other", input, now, "2");
    list = upsertPreset(list, " prod ", { ...input, mode: "drm" }, now, "3");
    expect(list.map((preset) => [preset.id, preset.name])).toEqual([
      ["3", "prod"],
      ["2", "Other"],
    ]);
  });

  it("caps the list", () => {
    let list = upsertPreset([], "p0", input, now, "0");
    for (let index = 1; index <= MAX_PRESETS + 5; index++) list = upsertPreset(list, `p${index}`, input, now, String(index));
    expect(list).toHaveLength(MAX_PRESETS);
  });
});

describe("console filter", () => {
  const make = (id: number, level: PlayerLogEntry["level"], message = "m"): PlayerLogEntry => ({ id, time: 0, level, category: "media", message });
  const entries = [make(1, "debug"), make(2, "info", "Manifest parsed"), make(3, "warn"), make(4, "error")];

  it("filters by minimum level and search", () => {
    expect(filterEntries(entries, { level: "info", category: "all", search: "" }).matched).toBe(3);
    expect(filterEntries(entries, { level: "warn", category: "all", search: "" }).rows.map((entry) => entry.id)).toEqual([3, 4]);
    expect(filterEntries(entries, { level: "all", category: "all", search: "manifest" }).rows.map((entry) => entry.id)).toEqual([2]);
    expect(filterEntries(entries, { level: "all", category: "drm", search: "" }).matched).toBe(0);
  });

  it("keeps only the newest rows", () => {
    const many = Array.from({ length: MAX_VISIBLE_ROWS + 10 }, (_, index) => make(index, "info"));
    const { rows, matched } = filterEntries(many, { level: "all", category: "all", search: "" });
    expect(matched).toBe(MAX_VISIBLE_ROWS + 10);
    expect(rows[0].id).toBe(10);
  });

  it("counts by level", () => {
    expect(countByLevel(entries)).toEqual({ debug: 1, info: 1, warn: 1, error: 1 });
  });
});

describe("describeTrack", () => {
  it("formats video and audio-only tracks", () => {
    expect(describeTrack({ width: 1280, height: 720, bandwidth: 2_400_000, codecs: "avc1.64001f" })).toBe("1280×720 · 2,400 kbps · avc1.64001f");
    expect(describeTrack({ width: null, height: null, bandwidth: 128_000, codecs: null })).toBe("audio · 128 kbps · ?");
    expect(describeTrack(null)).toBe("unknown");
  });
});
