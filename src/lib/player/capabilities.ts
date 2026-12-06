import type { Capabilities, SupportState } from "@/types/player";
import { detectBrowser } from "./browser";

/** Codecs that most often explain "plays in Chrome, not in Safari" (or the reverse). */
const CODECS: Array<{ label: string; type: string }> = [
  { label: "H.264 / AVC", type: 'video/mp4; codecs="avc1.64001F"' },
  { label: "H.265 / HEVC", type: 'video/mp4; codecs="hvc1.1.6.L93.B0"' },
  { label: "AV1", type: 'video/mp4; codecs="av01.0.05M.08"' },
  { label: "VP9", type: 'video/mp4; codecs="vp09.00.10.08"' },
  { label: "AAC", type: 'audio/mp4; codecs="mp4a.40.2"' },
  { label: "Dolby Digital (AC-3)", type: 'audio/mp4; codecs="ac-3"' },
  { label: "Dolby Digital+ (E-AC-3)", type: 'audio/mp4; codecs="ec-3"' },
];

/** Shaka's probe result keyed by key-system id; null means "not supported". */
export type DrmProbe = Record<string, unknown | null>;

function drmState(probe: DrmProbe | null, keySystems: string[]): SupportState {
  if (!probe) return "unknown";
  return keySystems.some((keySystem) => probe[keySystem]) ? "yes" : "no";
}

/** Maps Shaka's `probeSupport().drm` to our four rows. Pure, so it is unit tested. */
export function drmSupportFromProbe(probe: DrmProbe | null): Capabilities["drm"] {
  return {
    widevine: drmState(probe, ["com.widevine.alpha"]),
    playready: drmState(probe, ["com.microsoft.playready", "com.microsoft.playready.recommendation", "com.chromecast.playready"]),
    fairplay: drmState(probe, ["com.apple.fps", "com.apple.fps.1_0"]),
    clearkey: drmState(probe, ["org.w3.clearkey"]),
  };
}

interface MediaSourceLike {
  isTypeSupported(type: string): boolean;
}

/**
 * Reads what this browser can do. Browser-only (uses window/navigator).
 * `drmProbe` comes from Shaka so we test DRM the same way the player will use it.
 */
export function probeCapabilities(drmProbe: DrmProbe | null): Capabilities {
  const nav = navigator as Navigator & { brave?: unknown };
  const win = window as Window & { ManagedMediaSource?: MediaSourceLike; MediaSource?: MediaSourceLike };
  const video = document.createElement("video");
  const source: MediaSourceLike | undefined = win.MediaSource ?? win.ManagedMediaSource;

  return {
    browser: detectBrowser(nav.userAgent, Boolean(nav.brave)),
    secureContext: window.isSecureContext,
    mse: typeof win.MediaSource !== "undefined",
    managedMse: typeof win.ManagedMediaSource !== "undefined",
    nativeHls: video.canPlayType("application/vnd.apple.mpegurl") !== "",
    eme: typeof nav.requestMediaKeySystemAccess === "function",
    drm: drmSupportFromProbe(drmProbe),
    codecs: CODECS.map((codec) => ({
      label: codec.label,
      supported: source ? safeIsTypeSupported(source, codec.type) : video.canPlayType(codec.type) !== "",
    })),
  };
}

function safeIsTypeSupported(source: MediaSourceLike, type: string): boolean {
  try {
    return source.isTypeSupported(type);
  } catch {
    return false;
  }
}
