import { describe, expect, it } from "vitest";
import type { StreamInput } from "@/types/player";
import { explainFailure, failedRequestRecord, requestTypeName } from "./failure-explainer";
import { EMPTY_STREAM_INPUT } from "./stream-input";
import { makeCaps, SAFARI_CAPS } from "./test-caps";

const free: StreamInput = { ...EMPTY_STREAM_INPUT, streamUrl: "https://cdn.test/a.mpd" };
const drm: StreamInput = { ...free, mode: "drm", drm: { ...EMPTY_STREAM_INPUT.drm, licenseUrl: "https://lic.test" } };

describe("explainFailure", () => {
  it("names the HTTP status and request type for 1001", () => {
    const result = explainFailure({ code: 1001, category: 1, data: ["https://cdn.test/a.mpd", 403, "", {}, 0] }, makeCaps(), free);
    expect(result.title).toBe("HTTP 403 on manifest request");
    expect(result.reason).toContain("token");
  });

  it("points at CORS for 1002", () => {
    const result = explainFailure({ code: 1002, category: 1, data: ["https://lic.test", {}, 2] }, makeCaps(), drm);
    expect(result.title).toContain("license");
    expect(result.reason).toContain("CORS");
  });

  it("explains a license CORS failure inside 6007", () => {
    const result = explainFailure({ code: 6007, category: 6, data: [{ code: 1002, data: [] }] }, makeCaps(), drm);
    expect(result.reason).toContain("CORS");
  });

  it("explains a license HTTP error inside 6007", () => {
    const result = explainFailure({ code: 6007, category: 6, data: [{ code: 1001, data: ["u", 401] }] }, makeCaps(), drm);
    expect(result.reason).toContain("HTTP 401");
  });

  it("explains Widevine-only content in Safari for 6001", () => {
    const result = explainFailure({ code: 6001, category: 6, data: [] }, makeCaps(SAFARI_CAPS), drm);
    expect(result.reason).toContain("only supports FairPlay");
  });

  it("explains a browser with no DRM module at all", () => {
    const caps = makeCaps({ drm: { widevine: "no", playready: "no", fairplay: "no", clearkey: "yes" } });
    expect(explainFailure({ code: 6001, category: 6, data: [] }, caps, drm).reason).toContain("no Widevine, PlayReady or FairPlay");
  });

  it("tells the user to switch to DRM mode for encrypted content", () => {
    expect(explainFailure({ code: 6010, category: 6, data: [] }, makeCaps(), free).reason).toContain("DRM tab");
    expect(explainFailure({ code: 6001, category: 6, data: [] }, makeCaps(), free).reason).toContain("DRM tab");
  });

  it("has a fallback for unknown codes", () => {
    expect(explainFailure({ code: 9999, category: 7, data: [] }, makeCaps(), free).title).toBe("Player error 9999");
  });
});

describe("requestTypeName", () => {
  it("maps Shaka request types", () => {
    expect(requestTypeName(0)).toBe("manifest");
    expect(requestTypeName(2)).toBe("license");
    expect(requestTypeName(5)).toBe("certificate");
    expect(requestTypeName(42)).toBe("type 42");
    expect(requestTypeName(undefined)).toBe("request");
  });
});

describe("failedRequestRecord", () => {
  it("builds a failed HAR record for HTTP errors only", () => {
    expect(failedRequestRecord({ code: 1001, category: 1, data: ["https://a.test/m.mpd", 404, "", {}, 0] })).toMatchObject({ url: "https://a.test/m.mpd", requestType: "manifest", status: 404, ok: false });
    expect(failedRequestRecord({ code: 1002, category: 1, data: ["https://l.test", {}, 2] })).toMatchObject({ requestType: "license", status: null });
    expect(failedRequestRecord({ code: 6001, category: 6, data: [] })).toBeNull();
  });
});
