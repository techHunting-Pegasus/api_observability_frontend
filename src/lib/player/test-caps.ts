import type { Capabilities } from "@/types/player";

/** Test helper: a Chrome-like capability set, overridable per test. Used only by *.test.ts files. */
export function makeCaps(overrides: Partial<Capabilities> = {}): Capabilities {
  return {
    browser: { name: "Chrome", version: "131", engine: "Blink", os: "macOS" },
    secureContext: true,
    mse: true,
    managedMse: false,
    nativeHls: false,
    eme: true,
    drm: { widevine: "yes", playready: "no", fairplay: "no", clearkey: "yes" },
    codecs: [],
    ...overrides,
  };
}

export const SAFARI_CAPS: Partial<Capabilities> = {
  browser: { name: "Safari", version: "18.2", engine: "WebKit", os: "macOS" },
  nativeHls: true,
  drm: { widevine: "no", playready: "no", fairplay: "yes", clearkey: "yes" },
};
