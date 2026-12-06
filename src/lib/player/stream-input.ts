import { z } from "zod";
import type { Capabilities, DrmSystem, StreamInput } from "@/types/player";

export type StreamType = "hls" | "dash" | "mp4" | "unknown";

/** `URL.canParse` is missing in Safari 16, so parse by hand. */
function isParsableUrl(value: string): boolean {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

const httpUrl = z
  .string()
  .trim()
  .min(1, "Required")
  .refine((value) => /^https?:\/\//i.test(value), "Must start with http:// or https://")
  .refine((value) => isParsableUrl(value), "Not a valid URL");

const optionalHttpUrl = z
  .string()
  .trim()
  .refine((value) => value === "" || (/^https?:\/\//i.test(value) && isParsableUrl(value)), "Must be a valid http(s) URL");

/** Form validation. License URL is only required in DRM mode, certificate only for FairPlay. */
export const streamInputSchema = z
  .object({
    mode: z.enum(["free", "drm"]),
    streamUrl: httpUrl,
    drm: z.object({
      system: z.enum(["auto", "widevine", "playready", "fairplay"]),
      licenseUrl: optionalHttpUrl,
      certificateUrl: optionalHttpUrl,
      headersText: z.string(),
      fairPlayRequestFormat: z.enum(["raw", "spc-form", "json"]),
    }),
  })
  .superRefine((input, ctx) => {
    if (input.mode !== "drm") return;
    if (!input.drm.licenseUrl) ctx.addIssue({ code: "custom", path: ["drm", "licenseUrl"], message: "License URL is required for DRM" });
    if (input.drm.system === "fairplay" && !input.drm.certificateUrl) {
      ctx.addIssue({ code: "custom", path: ["drm", "certificateUrl"], message: "FairPlay needs a certificate URL" });
    }
  });

export const EMPTY_STREAM_INPUT: StreamInput = {
  mode: "free",
  streamUrl: "",
  drm: { system: "auto", licenseUrl: "", certificateUrl: "", headersText: "", fairPlayRequestFormat: "raw" },
};

/** Guesses the format from the URL path (query string ignored). */
export function guessStreamType(url: string): StreamType {
  let path = url;
  try {
    path = new URL(url).pathname;
  } catch {
    // keep the raw string
  }
  const lower = path.toLowerCase();
  if (lower.endsWith(".m3u8") || lower.includes(".m3u8/")) return "hls";
  if (lower.endsWith(".mpd") || lower.includes(".mpd/")) return "dash";
  if (/\.(mp4|m4v|mov|webm)$/.test(lower)) return "mp4";
  return "unknown";
}

/** Parses "Name: value" lines. Blank lines and lines without a colon are ignored. */
export function parseHeaderLines(text: string): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const colon = line.indexOf(":");
    if (colon <= 0) continue;
    const name = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();
    if (name) headers[name] = value;
  }
  return headers;
}

/** Shaka key-system ids for each DRM choice. */
export const KEY_SYSTEMS: Record<Exclude<DrmSystem, "auto">, string> = {
  widevine: "com.widevine.alpha",
  playready: "com.microsoft.playready",
  fairplay: "com.apple.fps",
};

export interface PreflightIssue {
  level: "warn" | "error";
  message: string;
}

/**
 * Checks that can be answered before loading anything, so the user gets a
 * clear reason instead of a cryptic player error. Issues are warnings: we still
 * try to play, because browsers sometimes surprise us.
 */
export function preflightChecks(input: StreamInput, caps: Capabilities, pageProtocol: string): PreflightIssue[] {
  const issues: PreflightIssue[] = [];
  const urls = [input.streamUrl, input.mode === "drm" ? input.drm.licenseUrl : "", input.mode === "drm" ? input.drm.certificateUrl : ""];
  if (pageProtocol === "https:" && urls.some((url) => url.toLowerCase().startsWith("http://"))) {
    issues.push({
      level: "error",
      message: "Mixed content: this page is https:// but a stream/license URL is http://. The browser will block it. Use an https:// URL.",
    });
  }

  const type = guessStreamType(input.streamUrl);
  if (type === "hls" && !caps.mse && !caps.managedMse && !caps.nativeHls) {
    issues.push({ level: "error", message: `${caps.browser.name} can't play HLS here: no MediaSource and no native HLS.` });
  }
  if (type === "dash" && !caps.mse && !caps.managedMse) {
    issues.push({ level: "error", message: `${caps.browser.name} has no MediaSource Extensions, so DASH can't play here.` });
  }
  if (type === "unknown") {
    issues.push({ level: "warn", message: "Can't tell the format from the URL (no .m3u8 / .mpd / .mp4). The player will guess from the server's Content-Type." });
  }

  if (input.mode !== "drm") return issues;

  if (!caps.secureContext) issues.push({ level: "error", message: "DRM (EME) only works on https:// pages or localhost." });
  if (!caps.eme) issues.push({ level: "error", message: `${caps.browser.name} has no EME (Encrypted Media Extensions), so no DRM stream can play.` });

  const system = input.drm.system;
  if (system !== "auto" && caps.drm[system] === "no") {
    issues.push({ level: "error", message: drmUnsupportedMessage(system, caps) });
  }
  if (system === "auto" && caps.drm.widevine === "no" && caps.drm.playready === "no" && caps.drm.fairplay === "no") {
    issues.push({ level: "error", message: `${caps.browser.name} reports no supported DRM system (Widevine, PlayReady and FairPlay all unavailable).` });
  }
  return issues;
}

const DRM_LABEL: Record<Exclude<DrmSystem, "auto">, string> = { widevine: "Widevine", playready: "PlayReady", fairplay: "FairPlay" };

/** Plain-English reason a DRM system is missing, with the usual fix. */
export function drmUnsupportedMessage(system: Exclude<DrmSystem, "auto">, caps: Capabilities): string {
  const browser = caps.browser.name;
  const label = DRM_LABEL[system];
  if (system === "fairplay") return `${label} only works in Safari (macOS/iOS). ${browser} doesn't support it. Use Widevine here, or test in Safari.`;
  if (system === "widevine" && caps.browser.engine === "WebKit") {
    return `${label} isn't available in ${browser} (WebKit). Safari only supports FairPlay. Test this stream in Chrome/Brave/Firefox, or use a FairPlay stream.`;
  }
  if (system === "widevine" && caps.browser.name === "Brave") {
    return `${label} is off in Brave by default. Enable it in brave://settings/extensions ("Widevine"), then reload.`;
  }
  if (system === "playready") return `${label} isn't available in ${browser}. It's mainly supported in Edge on Windows.`;
  return `${label} isn't available in ${browser}.`;
}
