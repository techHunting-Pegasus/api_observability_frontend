import type { Capabilities, NetworkRecord, StreamInput } from "@/types/player";
import { drmUnsupportedMessage } from "./stream-input";

/** The parts of a Shaka error we use. Plain data so this file stays testable without Shaka. */
export interface PlayerErrorInfo {
  code: number;
  category: number;
  data: unknown[];
}

export interface Explanation {
  title: string;
  reason: string;
}

/** Shaka's NetworkingEngine.RequestType numbers, as readable names. */
export function requestTypeName(type: unknown): string {
  const names: Record<number, string> = {
    0: "manifest",
    1: "segment",
    2: "license",
    3: "app",
    4: "timing",
    5: "certificate",
    6: "key",
    7: "ads",
    8: "content steering",
    9: "cmcd",
    11: "fingerprint",
    12: "playlist",
  };
  return typeof type === "number" ? (names[type] ?? `type ${type}`) : "request";
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/**
 * Turns a Shaka error code into a sentence a developer can act on,
 * using what we know about this browser and the stream settings.
 * Codes: https://shaka-player-demo.appspot.com/docs/api/shaka.util.Error.html
 */
export function explainFailure(error: PlayerErrorInfo, caps: Capabilities, input: StreamInput): Explanation {
  const browser = caps.browser.name;
  const { code, data } = error;

  switch (code) {
    case 1001: {
      const status = data[1];
      const what = requestTypeName(data[4]);
      const hint = status === 401 || status === 403 ? " The token/headers are missing, wrong or expired, or the CDN blocks this origin/region." : status === 404 ? " Check the URL path." : "";
      return { title: `HTTP ${String(status)} on ${what} request`, reason: `The server answered ${String(status)} for ${text(data[0])}.${hint}` };
    }
    case 1002: {
      const what = requestTypeName(data[2]);
      return {
        title: `${what} request failed (network or CORS)`,
        reason:
          `The browser couldn't read the ${what} response from ${text(data[0])}. Most often this is CORS: the server doesn't send ` +
          `Access-Control-Allow-Origin for this site, so ${browser} hides the response. It can also be a DNS/SSL/offline problem. ` +
          `Open the browser's Network tab to confirm.`,
      };
    }
    case 1003:
      return { title: "Request timed out", reason: `No response from ${text(data[0])} in time. The server is slow or unreachable from this network.` };
    case 1000:
      return { title: "Unsupported URL scheme", reason: "Only http:// and https:// URLs can be played here." };
    case 4000:
      return { title: "Unknown stream format", reason: "The player couldn't tell if this is HLS, DASH or MP4. Use a URL ending in .m3u8, .mpd or .mp4, or check the server's Content-Type." };
    case 4032:
      return {
        title: "Content not supported by this browser",
        reason: `None of the stream's codecs/variants can play in ${browser}. Common cause: HEVC/Dolby/AV1 only streams. Check the codec table above.`,
      };
    case 3014:
    case 3015:
      return { title: "Media decode error", reason: `${browser} rejected a media segment (MediaSource error). Often a codec this browser can't decode or a broken segment.` };
    case 3016:
      return { title: "Video element error", reason: `The <video> element reported an error (MediaError code ${String(data[0] ?? "?")}). Usually a decode or unsupported-format problem in ${browser}.` };
    case 3017:
      return { title: "Buffer full", reason: "The browser ran out of buffer space (QuotaExceeded)." };
    case 6000:
    case 6001:
      return { title: "No usable DRM system", reason: noKeySystemReason(caps, input) };
    case 6002:
    case 6003:
      return { title: "DRM module failed to start", reason: `${browser} couldn't create the CDM. In Brave check Widevine is enabled; in Chrome check you're not in a restricted profile.` };
    case 6004:
      return { title: "Invalid FairPlay certificate", reason: "The certificate downloaded from the certificate URL was rejected. Check it is the DER certificate from your DRM vendor (not a PEM/JSON wrapper)." };
    case 6006:
      return { title: "Couldn't create license request", reason: "The CDM refused to build a license request. For FairPlay this usually means the content ID / init data didn't match what the CDM expected." };
    case 6007:
      return { title: "License request failed", reason: licenseFailureReason(data, browser) };
    case 6008:
      return {
        title: "License response rejected",
        reason:
          "The license server answered, but the CDM couldn't use the response. For FairPlay, try another 'License request format' (raw / spc= / JSON). " +
          "Otherwise the license may be for a different key or the server returned an error page.",
      };
    case 6010:
      return { title: "Encrypted stream without DRM settings", reason: "This stream is encrypted. Switch to the DRM tab and add the license URL." };
    case 6012:
      return { title: "No license server", reason: "The stream is encrypted but no license URL was set for the DRM system it uses." };
    case 6014:
      return { title: "License expired", reason: "The license server returned a license that's already expired." };
    case 6015:
      return { title: "Certificate required", reason: "FairPlay needs a server certificate. Add the certificate URL." };
    case 6017:
      return { title: "Certificate download failed", reason: "The certificate URL couldn't be fetched (network, CORS or HTTP error)." };
    case 7000:
      return { title: "Load interrupted", reason: "A new load started before the previous one finished. This is expected when you press Play again." };
    default:
      return { title: `Player error ${code}`, reason: "See the error code in the Shaka docs: https://shaka-player-demo.appspot.com/docs/api/shaka.util.Error.html" };
  }
}

function noKeySystemReason(caps: Capabilities, input: StreamInput): string {
  const system = input.drm.system;
  if (input.mode !== "drm") return "The stream is encrypted but no DRM was configured. Switch to the DRM tab.";
  if (system !== "auto" && caps.drm[system] === "no") return drmUnsupportedMessage(system, caps);
  const anyDrm = caps.drm.widevine === "yes" || caps.drm.playready === "yes" || caps.drm.fairplay === "yes";
  if (!anyDrm) {
    const fix = caps.browser.name === "Brave" ? "Enable Widevine in brave://settings/extensions and reload." : "Plain Chromium and embedded browsers ship without Widevine; use Chrome, Edge, Firefox or Safari.";
    return `${caps.browser.name} has no Widevine, PlayReady or FairPlay module, so no DRM stream can play here. ${fix}`;
  }
  if (caps.browser.engine === "WebKit") {
    return `${caps.browser.name} only supports FairPlay. This stream probably only has Widevine/PlayReady keys (common for DASH). Use an HLS FairPlay version of the stream, or test in Chrome.`;
  }
  return `The stream's DRM systems don't match what ${caps.browser.name} supports. Check which DRM the stream is packaged for.`;
}

function licenseFailureReason(data: unknown[], browser: string): string {
  // data[0] is the underlying network error, which carries its own code and data.
  const inner = data[0] as { code?: number; data?: unknown[] } | undefined;
  if (inner?.code === 1001) {
    const status = inner.data?.[1];
    return `The license server answered HTTP ${String(status)}. Usually a missing/expired token header, wrong content ID, or the license URL doesn't match this DRM system.`;
  }
  if (inner?.code === 1002) {
    return `${browser} couldn't read the license response. Almost always CORS: the license server doesn't allow requests from this website. Ask the DRM vendor to allow this origin, or test from an allowed domain.`;
  }
  return "The license request didn't succeed. Check the license URL and headers.";
}

/**
 * For failed HTTP requests (codes 1001-1003) returns a network record so the
 * failure also shows up in the HAR export. Null for every other error.
 */
export function failedRequestRecord(error: PlayerErrorInfo): NetworkRecord | null {
  const { code, data } = error;
  if (code === 1001) return { url: text(data[0]), requestType: requestTypeName(data[4]), method: "GET", status: typeof data[1] === "number" ? data[1] : null, durationMs: null, bytes: null, ok: false };
  if (code === 1002) return { url: text(data[0]), requestType: requestTypeName(data[2]), method: "GET", status: null, durationMs: null, bytes: null, ok: false };
  if (code === 1003) return { url: text(data[0]), requestType: requestTypeName(data[1]), method: "GET", status: null, durationMs: null, bytes: null, ok: false };
  return null;
}
