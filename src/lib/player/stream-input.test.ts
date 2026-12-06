import { describe, expect, it } from "vitest";
import type { StreamInput } from "@/types/player";
import { EMPTY_STREAM_INPUT, guessStreamType, parseHeaderLines, preflightChecks, streamInputSchema } from "./stream-input";
import { makeCaps, SAFARI_CAPS } from "./test-caps";

function input(overrides: Partial<StreamInput> = {}, drm: Partial<StreamInput["drm"]> = {}): StreamInput {
  return { ...EMPTY_STREAM_INPUT, streamUrl: "https://cdn.test/a.m3u8", ...overrides, drm: { ...EMPTY_STREAM_INPUT.drm, ...drm } };
}

describe("guessStreamType", () => {
  it("uses the path, ignoring the query string", () => {
    expect(guessStreamType("https://x.test/master.m3u8?token=1")).toBe("hls");
    expect(guessStreamType("https://x.test/manifest.mpd")).toBe("dash");
    expect(guessStreamType("https://x.test/movie.MP4")).toBe("mp4");
    expect(guessStreamType("https://x.test/play?id=7")).toBe("unknown");
  });
});

describe("parseHeaderLines", () => {
  it("parses Name: value lines and skips junk", () => {
    expect(parseHeaderLines("Authorization: Bearer a:b\n\nbad line\n x-token :  t1 ")).toEqual({ Authorization: "Bearer a:b", "x-token": "t1" });
  });
});

describe("streamInputSchema", () => {
  it("accepts a free stream with only a URL", () => {
    expect(streamInputSchema.safeParse(input()).success).toBe(true);
  });

  it("rejects a non-http URL", () => {
    expect(streamInputSchema.safeParse(input({ streamUrl: "ftp://x" })).success).toBe(false);
  });

  it("requires a license URL in DRM mode and a certificate for FairPlay", () => {
    const result = streamInputSchema.safeParse(input({ mode: "drm" }, { system: "fairplay" }));
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((issue) => issue.path.join("."));
    expect(paths).toEqual(expect.arrayContaining(["drm.licenseUrl", "drm.certificateUrl"]));
  });
});

describe("preflightChecks", () => {
  it("flags mixed content on an https page", () => {
    const issues = preflightChecks(input({ streamUrl: "http://cdn.test/a.m3u8" }), makeCaps(), "https:");
    expect(issues[0]).toMatchObject({ level: "error" });
    expect(issues[0].message).toContain("Mixed content");
  });

  it("explains Widevine in Safari", () => {
    const issues = preflightChecks(input({ mode: "drm" }, { system: "widevine", licenseUrl: "https://l.test" }), makeCaps(SAFARI_CAPS), "https:");
    expect(issues.map((issue) => issue.message).join(" ")).toContain("Safari only supports FairPlay");
  });

  it("explains FairPlay in Chrome", () => {
    const issues = preflightChecks(input({ mode: "drm" }, { system: "fairplay", licenseUrl: "https://l.test" }), makeCaps(), "https:");
    expect(issues.map((issue) => issue.message).join(" ")).toContain("FairPlay only works in Safari");
  });

  it("explains how to enable Widevine in Brave", () => {
    const caps = makeCaps({ browser: { name: "Brave", version: "1", engine: "Blink", os: "macOS" }, drm: { widevine: "no", playready: "no", fairplay: "no", clearkey: "yes" } });
    const issues = preflightChecks(input({ mode: "drm" }, { system: "widevine", licenseUrl: "https://l.test" }), caps, "https:");
    expect(issues.map((issue) => issue.message).join(" ")).toContain("brave://settings");
  });

  it("has no issues for a normal HLS stream in Chrome", () => {
    expect(preflightChecks(input(), makeCaps(), "https:")).toEqual([]);
  });

  it("warns when the format can't be guessed", () => {
    expect(preflightChecks(input({ streamUrl: "https://x.test/play" }), makeCaps(), "https:")[0].level).toBe("warn");
  });
});
