import type shaka from "shaka-player";
import type { Capabilities, PlayerMetrics, StreamInput } from "@/types/player";
import { buildDrmConfig, wrapFairPlaySpc } from "./drm-config";
import { explainFailure, failedRequestRecord, requestTypeName, type PlayerErrorInfo } from "./failure-explainer";
import type { LogStore } from "./log-store";
import { toMetrics, type MetricCounters } from "./metrics";
import type { ShakaLib } from "./shaka-loader";
import { guessStreamType, parseHeaderLines, preflightChecks } from "./stream-input";

/**
 * What the UI needs from a player (Strategy/Adapter pattern): the page never
 * touches Shaka directly, so the library can be swapped or faked in one place.
 */
export interface PlayerEngine {
  load(input: StreamInput): Promise<void>;
  getMetrics(): PlayerMetrics;
  destroy(): Promise<void>;
}

const MIME_BY_TYPE = { hls: "application/x-mpegurl", dash: "application/dash+xml", mp4: "video/mp4" } as const;
type ShakaEvent = Event & Record<string, unknown>;

/** Short text for a variant track: "1280×720 · 2,400 kbps · avc1.64001f,mp4a.40.2". */
export function describeTrack(track: { width: number | null; height: number | null; bandwidth: number; codecs: string | null } | null | undefined): string {
  if (!track) return "unknown";
  const size = track.width && track.height ? `${track.width}×${track.height}` : "audio";
  return `${size} · ${Math.round(track.bandwidth / 1000).toLocaleString("en-US")} kbps · ${track.codecs ?? "?"}`;
}

/** Shaka Player implementation of PlayerEngine. Every event becomes a console entry. */
export class ShakaEngine implements PlayerEngine {
  private player: shaka.Player | null = null;
  private input: StreamInput | null = null;
  private counters: MetricCounters = { startupMs: null, rebufferCount: 0, variantSwitches: 0 };
  private loadStartedAt = 0;
  private loggedErrors = new WeakSet<object>();
  private removeVideoListeners: (() => void) | null = null;

  constructor(
    private readonly lib: ShakaLib,
    private readonly video: HTMLVideoElement,
    private readonly log: LogStore,
    private readonly caps: Capabilities,
  ) {}

  async load(input: StreamInput): Promise<void> {
    await this.unloadCurrent();
    this.input = input;
    this.counters = { startupMs: null, rebufferCount: 0, variantSwitches: 0 };
    const type = guessStreamType(input.streamUrl);
    this.log.add({ level: "info", category: "player", message: `── New session: ${input.mode === "drm" ? `DRM (${input.drm.system})` : "free"} ${type.toUpperCase()} stream`, data: { url: input.streamUrl } });
    for (const issue of preflightChecks(input, this.caps, window.location.protocol)) {
      this.log.add({ level: issue.level, category: "env", message: `Pre-check: ${issue.message}` });
    }

    const player = new this.lib.Player();
    this.player = player;
    try {
      await player.attach(this.video);
      this.attachPlayerListeners(player);
      this.attachVideoListeners();
      this.configure(player, input);
      this.loadStartedAt = performance.now();
      await player.load(input.streamUrl, null, type === "unknown" ? undefined : MIME_BY_TYPE[type]);
      if (this.player !== player) return; // a newer load replaced this one
      this.logLoaded(player);
      await this.tryAutoplay();
    } catch (error) {
      if (this.player === player) this.logError(error);
    }
  }

  getMetrics(): PlayerMetrics {
    const stats = this.player ? this.player.getStats() : null;
    return toMetrics(stats, this.counters);
  }

  async destroy(): Promise<void> {
    await this.unloadCurrent();
  }

  private async unloadCurrent(): Promise<void> {
    this.removeVideoListeners?.();
    this.removeVideoListeners = null;
    const player = this.player;
    this.player = null;
    if (!player) return;
    try {
      await player.destroy();
    } catch (error) {
      this.log.add({ level: "warn", category: "player", message: `Previous player didn't shut down cleanly: ${String(error)}` });
    }
  }

  private configure(player: shaka.Player, input: StreamInput): void {
    if (input.mode === "drm") {
      const drm = buildDrmConfig(input.drm);
      player.configure({ drm: { servers: drm.servers, advanced: drm.advanced } });
      this.log.add({ level: "info", category: "drm", message: `DRM configured for ${Object.keys(drm.servers).join(", ")}`, data: { licenseUrl: input.drm.licenseUrl, certificateUrl: input.drm.certificateUrl || null } });
    }
    const net = player.getNetworkingEngine();
    if (!net) return;
    net.registerRequestFilter((requestType, request) => this.onRequest(requestType, request, input));
    net.registerResponseFilter((requestType, response) => this.onResponse(requestType, response, input));
  }

  /** Adds license headers, wraps the FairPlay SPC, and logs DRM calls and retries. */
  private onRequest(requestType: number, request: shaka.extern.Request, input: StreamInput): void {
    const { LICENSE, SERVER_CERTIFICATE } = this.lib.net.NetworkingEngine.RequestType;
    const isDrmCall = requestType === LICENSE || requestType === SERVER_CERTIFICATE;
    if (isDrmCall && input.mode === "drm") Object.assign(request.headers, parseHeaderLines(input.drm.headersText));

    const isFairPlay = request.drmInfo?.keySystem.startsWith("com.apple.fps");
    if (requestType === LICENSE && isFairPlay && request.body) {
      const spc = this.lib.util.BufferUtils.toUint8(request.body);
      const wrapped = wrapFairPlaySpc(spc, input.drm.fairPlayRequestFormat);
      if (wrapped) {
        request.body = wrapped.body;
        request.headers["Content-Type"] = wrapped.contentType;
      }
    }
    if (isDrmCall) {
      this.log.add({ level: "info", category: "drm", message: `→ ${requestTypeName(requestType)} request ${request.method} ${request.uris[0]}`, data: { keySystem: request.drmInfo?.keySystem ?? null, headers: request.headers } });
    }
    if (request.attempt > 0) {
      this.log.add({ level: "warn", category: "network", message: `Retry #${request.attempt} for ${requestTypeName(requestType)}: ${request.uris[0]}` });
    }
  }

  /** Logs every finished request (feeds the console and the HAR export). */
  private onResponse(requestType: number, response: shaka.extern.Response, input: StreamInput): void {
    const { LICENSE } = this.lib.net.NetworkingEngine.RequestType;
    const typeName = requestTypeName(requestType);
    const bytes = response.data.byteLength;
    const isDrmCall = typeName === "license" || typeName === "certificate";
    this.log.add({
      level: isDrmCall ? "info" : "debug",
      category: isDrmCall ? "drm" : "network",
      message: `← ${typeName} ${response.status ?? 200} in ${Math.round(response.timeMs ?? 0)} ms (${bytes.toLocaleString("en-US")} bytes)${response.fromCache ? " [cache]" : ""}`,
      network: { url: response.uri, requestType: typeName, method: response.originalRequest.method, status: response.status ?? 200, durationMs: response.timeMs ?? null, bytes, ok: true },
    });
    const isFairPlay = response.originalRequest.drmInfo?.keySystem.startsWith("com.apple.fps");
    if (requestType === LICENSE && isFairPlay && input.drm.fairPlayRequestFormat !== "raw") {
      // Unwraps base64 / <ckc>…</ckc> / JSON {"ckc": …} responses into raw CKC bytes.
      this.lib.drm.FairPlay.commonFairPlayResponse(requestType, response);
    }
  }

  private attachPlayerListeners(player: shaka.Player): void {
    const on = (name: string, handler: (event: ShakaEvent) => void) => player.addEventListener(name, (event) => handler(event as unknown as ShakaEvent));
    on("error", (event) => this.logError(event.detail));
    on("manifestparsed", () => this.log.add({ level: "info", category: "player", message: `Manifest parsed (${player.getManifestType?.() ?? "?"})` }));
    on("buffering", (event) => this.onBuffering(Boolean(event.buffering)));
    on("adaptation", (event) => this.onVariantSwitch("ABR switch", event.oldTrack, event.newTrack));
    on("variantchanged", (event) => this.onVariantSwitch("Variant changed", event.oldTrack, event.newTrack));
    on("trackschanged", () => this.log.add({ level: "debug", category: "abr", message: `Tracks: ${player.getVariantTracks().length} variants` }));
    on("drmsessionupdate", () => this.log.add({ level: "info", category: "drm", message: `License applied (key system ${player.keySystem() || "?"})` }));
    on("keystatuschanged", () => this.logKeyStatuses(player));
    on("expirationupdated", () => this.log.add({ level: "debug", category: "drm", message: `License expiration: ${formatExpiration(player.getExpiration())}` }));
    on("stalldetected", () => this.log.add({ level: "warn", category: "media", message: "Playback stall detected; the player is trying to recover" }));
    on("gapjumped", () => this.log.add({ level: "warn", category: "media", message: "Jumped over a gap in the buffered media" }));
    on("complete", () => this.log.add({ level: "info", category: "media", message: "Playback reached the end" }));
  }

  private attachVideoListeners(): void {
    const video = this.video;
    const handlers: Record<string, () => void> = {
      loadedmetadata: () => this.log.add({ level: "info", category: "media", message: `Metadata loaded: ${video.videoWidth}×${video.videoHeight}, duration ${Number.isFinite(video.duration) ? `${video.duration.toFixed(1)} s` : "live"}` }),
      playing: () => this.onPlaying(),
      pause: () => this.log.add({ level: "debug", category: "media", message: `Paused at ${video.currentTime.toFixed(1)} s` }),
      seeking: () => this.log.add({ level: "debug", category: "media", message: `Seeking to ${video.currentTime.toFixed(1)} s` }),
      ended: () => this.log.add({ level: "info", category: "media", message: "Video ended" }),
      encrypted: () => this.log.add({ level: "info", category: "drm", message: "Browser fired 'encrypted': the stream is DRM protected" }),
      error: () => this.log.add({ level: "error", category: "media", message: `<video> error: code ${video.error?.code ?? "?"} ${video.error?.message ?? ""}` }),
    };
    for (const [name, handler] of Object.entries(handlers)) video.addEventListener(name, handler);
    this.removeVideoListeners = () => {
      for (const [name, handler] of Object.entries(handlers)) video.removeEventListener(name, handler);
    };
  }

  private onPlaying(): void {
    if (this.counters.startupMs === null) {
      this.counters.startupMs = Math.round(performance.now() - this.loadStartedAt);
      this.log.add({ level: "info", category: "media", message: `▶ First frame playing after ${this.counters.startupMs} ms` });
    } else {
      this.log.add({ level: "debug", category: "media", message: "Playing" });
    }
  }

  private onBuffering(buffering: boolean): void {
    const afterStart = this.counters.startupMs !== null;
    if (buffering && afterStart) this.counters.rebufferCount++;
    this.log.add({
      level: buffering && afterStart ? "warn" : "debug",
      category: "media",
      message: buffering ? (afterStart ? `Rebuffering (#${this.counters.rebufferCount})` : "Buffering…") : "Buffering finished",
    });
  }

  private onVariantSwitch(label: string, oldTrack: unknown, newTrack: unknown): void {
    this.counters.variantSwitches++;
    type Track = Parameters<typeof describeTrack>[0];
    this.log.add({ level: "info", category: "abr", message: `${label}: ${describeTrack(oldTrack as Track)} → ${describeTrack(newTrack as Track)}` });
  }

  private logKeyStatuses(player: shaka.Player): void {
    const statuses = player.getKeyStatuses();
    const bad = Object.values(statuses).filter((status) => status !== "usable");
    this.log.add({ level: bad.length ? "warn" : "info", category: "drm", message: `Key status: ${JSON.stringify(statuses)}` });
    if (bad.includes("output-restricted")) {
      this.log.add({ level: "error", category: "drm", message: "Why: 'output-restricted' means HDCP or the display can't meet the content's protection level (e.g. external monitor, screen recording, or software-only CDM)." });
    }
  }

  private logLoaded(player: shaka.Player): void {
    const mode = player.getLoadMode() === this.lib.Player.LoadMode.SRC_EQUALS ? "native (browser plays the URL itself)" : "MediaSource (Shaka controls segments)";
    const variants = player.getVariantTracks();
    this.log.add({ level: "info", category: "player", message: `Loaded in ${Math.round(performance.now() - this.loadStartedAt)} ms · mode: ${mode} · ${variants.length} variants`, data: { variants: [...new Set(variants.map(describeTrack))].slice(0, 20), keySystem: player.keySystem() || null } });
    if (player.getLoadMode() === this.lib.Player.LoadMode.SRC_EQUALS) {
      this.log.add({ level: "info", category: "env", message: "Native playback: segment and bitrate events come from the browser, so fewer network/ABR logs are available (normal for FairPlay in Safari)." });
    }
  }

  private async tryAutoplay(): Promise<void> {
    try {
      await this.video.play();
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      if (name === "NotAllowedError") this.log.add({ level: "warn", category: "media", message: "Autoplay was blocked by the browser. Press play on the video." });
      else if (name !== "AbortError") this.log.add({ level: "error", category: "media", message: `video.play() failed: ${String(error)}` });
    }
  }

  /** Logs a Shaka error once (it can arrive both as an event and as a rejected load) plus a plain-English reason. */
  private logError(error: unknown): void {
    if (!error || typeof error !== "object") {
      this.log.add({ level: "error", category: "player", message: `Unknown error: ${String(error)}` });
      return;
    }
    if (this.loggedErrors.has(error)) return;
    this.loggedErrors.add(error);
    const info = error as Partial<PlayerErrorInfo> & { severity?: number; message?: string };
    if (typeof info.code !== "number") {
      this.log.add({ level: "error", category: "player", message: `Error: ${info.message ?? String(error)}` });
      return;
    }
    const critical = info.severity === this.lib.util.Error.Severity.CRITICAL;
    const plain: PlayerErrorInfo = { code: info.code, category: info.category ?? 0, data: info.data ?? [] };
    this.log.add({
      level: critical ? "error" : "warn",
      category: "player",
      message: `Shaka error ${info.code} (category ${info.category}, ${critical ? "critical" : "recoverable"})`,
      data: { data: plain.data },
      network: failedRequestRecord(plain) ?? undefined,
    });
    if (!this.input) return;
    const explanation = explainFailure(plain, this.caps, this.input);
    this.log.add({ level: critical ? "error" : "warn", category: "player", message: `Why: ${explanation.title}. ${explanation.reason}` });
  }
}

function formatExpiration(expiration: number): string {
  return Number.isFinite(expiration) ? new Date(expiration).toISOString() : "never";
}
