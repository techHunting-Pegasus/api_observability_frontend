/**
 * Types for the Player Analyzer (a browser-only stream debugger).
 * Nothing here is sent to the backend: logs live in memory, presets in localStorage.
 */

export type PlayerMode = "free" | "drm";

/** Which DRM to configure. "auto" sets the same license URL for every DRM and lets the player pick. */
export type DrmSystem = "auto" | "widevine" | "playready" | "fairplay";

/**
 * How the FairPlay SPC is sent to the license server. Vendors differ:
 * - raw: SPC bytes as the body (Apple's sample server, many vendors)
 * - spc-form: `spc=<base64>` form body
 * - json: `{"spc":"<base64>"}` JSON body
 */
export type FairPlayRequestFormat = "raw" | "spc-form" | "json";

export interface DrmInput {
  system: DrmSystem;
  licenseUrl: string;
  /** Required for FairPlay, optional for Widevine (service certificate). */
  certificateUrl: string;
  /** One "Header-Name: value" per line, sent with license and certificate requests. */
  headersText: string;
  fairPlayRequestFormat: FairPlayRequestFormat;
}

export interface StreamInput {
  mode: PlayerMode;
  streamUrl: string;
  drm: DrmInput;
}

export interface PlayerPreset {
  id: string;
  name: string;
  input: StreamInput;
  savedAt: string;
}

export type LogLevel = "debug" | "info" | "warn" | "error";
export type LogCategory = "env" | "player" | "network" | "drm" | "media" | "abr";

/** One finished network request, used for the console and the HAR export. */
export interface NetworkRecord {
  url: string;
  /** manifest, segment, license, certificate, ... */
  requestType: string;
  method: string;
  status: number | null;
  durationMs: number | null;
  bytes: number | null;
  ok: boolean;
}

export interface PlayerLogEntry {
  id: number;
  /** Epoch milliseconds. */
  time: number;
  level: LogLevel;
  category: LogCategory;
  message: string;
  data?: Record<string, unknown>;
  network?: NetworkRecord;
}

export interface BrowserInfo {
  name: string;
  version: string;
  /** Blink, WebKit or Gecko. Every browser on iOS is WebKit. */
  engine: "Blink" | "WebKit" | "Gecko" | "Unknown";
  os: string;
}

export type SupportState = "yes" | "no" | "unknown";

export interface Capabilities {
  browser: BrowserInfo;
  secureContext: boolean;
  mse: boolean;
  managedMse: boolean;
  nativeHls: boolean;
  eme: boolean;
  drm: Record<"widevine" | "playready" | "fairplay" | "clearkey", SupportState>;
  codecs: Array<{ label: string; supported: boolean }>;
}

/** Live numbers shown above the console. */
export interface PlayerMetrics {
  startupMs: number | null;
  rebufferCount: number;
  rebufferSeconds: number;
  bitrateKbps: number | null;
  resolution: string | null;
  estimatedBandwidthKbps: number | null;
  droppedFrames: number;
  variantSwitches: number;
}
