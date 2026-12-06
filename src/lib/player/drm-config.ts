import type { DrmInput } from "@/types/player";
import { KEY_SYSTEMS } from "./stream-input";

export interface ShakaDrmConfig {
  servers: Record<string, string>;
  advanced: Record<string, { serverCertificateUri: string }>;
}

/**
 * Turns the DRM form into Shaka's `drm` config.
 * "auto" gives every key system the same license URL; Shaka then uses the first one
 * that is both in the stream and supported by this browser.
 */
export function buildDrmConfig(drm: DrmInput): ShakaDrmConfig {
  const systems = drm.system === "auto" ? (Object.keys(KEY_SYSTEMS) as Array<keyof typeof KEY_SYSTEMS>) : [drm.system];
  const servers: Record<string, string> = {};
  const advanced: Record<string, { serverCertificateUri: string }> = {};
  for (const system of systems) {
    const keySystem = KEY_SYSTEMS[system];
    servers[keySystem] = drm.licenseUrl.trim();
    if (drm.certificateUrl.trim()) advanced[keySystem] = { serverCertificateUri: drm.certificateUrl.trim() };
  }
  return { servers, advanced };
}

/** Base64 of raw bytes (works in browsers and Node 16+). */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let index = 0; index < bytes.length; index++) binary += String.fromCharCode(bytes[index]);
  return btoa(binary);
}

/**
 * Wraps a FairPlay SPC in the body format the license server expects.
 * Returns null for "raw" (send the SPC bytes unchanged).
 */
export function wrapFairPlaySpc(spc: Uint8Array, format: DrmInput["fairPlayRequestFormat"]): { body: Uint8Array; contentType: string } | null {
  const base64 = bytesToBase64(spc);
  const encoder = new TextEncoder();
  if (format === "spc-form") return { body: encoder.encode(`spc=${encodeURIComponent(base64)}`), contentType: "application/x-www-form-urlencoded" };
  if (format === "json") return { body: encoder.encode(JSON.stringify({ spc: base64 })), contentType: "application/json" };
  return null;
}
