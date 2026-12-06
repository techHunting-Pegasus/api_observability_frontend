import { describe, expect, it } from "vitest";
import { detectBrowser } from "./browser";

const UA = {
  chromeMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  safariMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15",
  edgeWin: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.70",
  firefox: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0",
  chromeIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1",
};

describe("detectBrowser", () => {
  it("detects Chrome, Safari, Edge and Firefox with their engines", () => {
    expect(detectBrowser(UA.chromeMac)).toEqual({ name: "Chrome", version: "131.0.0.0", engine: "Blink", os: "macOS" });
    expect(detectBrowser(UA.safariMac)).toEqual({ name: "Safari", version: "18.2", engine: "WebKit", os: "macOS" });
    expect(detectBrowser(UA.edgeWin)).toMatchObject({ name: "Edge", engine: "Blink", os: "Windows" });
    expect(detectBrowser(UA.firefox)).toMatchObject({ name: "Firefox", version: "133.0", engine: "Gecko" });
  });

  it("reports Brave when navigator.brave exists (its UA looks like Chrome)", () => {
    expect(detectBrowser(UA.chromeMac, true)).toMatchObject({ name: "Brave", engine: "Blink" });
  });

  it("treats every iOS browser as WebKit", () => {
    expect(detectBrowser(UA.chromeIos)).toMatchObject({ name: "Chrome", engine: "WebKit", os: "iOS" });
  });

  it("falls back to Unknown", () => {
    expect(detectBrowser("curl/8.0")).toEqual({ name: "Unknown", version: "", engine: "Unknown", os: "Unknown" });
  });
});
