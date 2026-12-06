import type { Capabilities, PlayerLogEntry, StreamInput } from "@/types/player";
import { redactHeaders, redactUrl } from "./redact";
import { parseHeaderLines } from "./stream-input";

export type ExportFormat = "json" | "txt" | "har";

export interface ExportContext {
  entries: PlayerLogEntry[];
  capabilities: Capabilities | null;
  input: StreamInput | null;
  droppedCount: number;
  exportedAt: Date;
}

/** Stream settings with tokens masked, so the file can be shared. */
export function safeInputSummary(input: StreamInput | null): Record<string, unknown> | null {
  if (!input) return null;
  const summary: Record<string, unknown> = { mode: input.mode, streamUrl: redactUrl(input.streamUrl) };
  if (input.mode === "drm") {
    summary.drm = {
      system: input.drm.system,
      licenseUrl: redactUrl(input.drm.licenseUrl),
      certificateUrl: redactUrl(input.drm.certificateUrl),
      headers: redactHeaders(parseHeaderLines(input.drm.headersText)),
      fairPlayRequestFormat: input.drm.fairPlayRequestFormat,
    };
  }
  return summary;
}

export function buildJsonExport(ctx: ExportContext): string {
  const body = {
    tool: "Player Analyzer",
    exportedAt: ctx.exportedAt.toISOString(),
    environment: ctx.capabilities,
    stream: safeInputSummary(ctx.input),
    droppedEntries: ctx.droppedCount,
    entries: ctx.entries,
  };
  return JSON.stringify(body, null, 2);
}

function textLine(entry: PlayerLogEntry): string {
  const time = new Date(entry.time).toISOString();
  const data = entry.data ? ` ${JSON.stringify(entry.data)}` : "";
  return `${time} ${entry.level.toUpperCase().padEnd(5)} [${entry.category}] ${entry.message}${data}`;
}

export function buildTextExport(ctx: ExportContext): string {
  const header = [
    `Player Analyzer log, exported ${ctx.exportedAt.toISOString()}`,
    ctx.capabilities ? `Browser: ${ctx.capabilities.browser.name} ${ctx.capabilities.browser.version} (${ctx.capabilities.browser.engine}, ${ctx.capabilities.browser.os})` : "",
    ctx.input ? `Stream: ${JSON.stringify(safeInputSummary(ctx.input))}` : "",
    ctx.droppedCount > 0 ? `Note: ${ctx.droppedCount} older entries were dropped (log cap).` : "",
  ].filter(Boolean);
  return [...header, "", ...ctx.entries.map(textLine)].join("\n") + "\n";
}

/**
 * A minimal HAR 1.2 file with one entry per finished network request, so it can be
 * opened in Chrome DevTools or a HAR viewer. Bodies and headers are not included.
 */
export function buildHarExport(ctx: ExportContext): string {
  const browser = ctx.capabilities?.browser;
  const entries = ctx.entries
    .filter((entry) => entry.network)
    .map((entry) => {
      const net = entry.network!;
      const duration = net.durationMs ?? 0;
      return {
        startedDateTime: new Date(entry.time - duration).toISOString(),
        time: duration,
        _requestType: net.requestType,
        request: { method: net.method, url: net.url, httpVersion: "", headers: [], queryString: [], cookies: [], headersSize: -1, bodySize: -1 },
        response: {
          status: net.status ?? 0,
          statusText: net.ok ? "OK" : "Failed",
          httpVersion: "",
          headers: [],
          cookies: [],
          content: { size: net.bytes ?? 0, mimeType: "" },
          redirectURL: "",
          headersSize: -1,
          bodySize: net.bytes ?? -1,
        },
        cache: {},
        timings: { send: 0, wait: duration, receive: 0 },
      };
    });
  const har = {
    log: {
      version: "1.2",
      creator: { name: "Player Analyzer", version: "1.0" },
      browser: browser ? { name: browser.name, version: browser.version } : undefined,
      pages: [],
      entries,
    },
  };
  return JSON.stringify(har, null, 2);
}

export function buildExport(format: ExportFormat, ctx: ExportContext): { content: string; mimeType: string; extension: string } {
  if (format === "json") return { content: buildJsonExport(ctx), mimeType: "application/json", extension: "json" };
  if (format === "har") return { content: buildHarExport(ctx), mimeType: "application/json", extension: "har" };
  return { content: buildTextExport(ctx), mimeType: "text/plain", extension: "txt" };
}

/** Saves text as a file in the browser. Nothing leaves the machine. */
export function downloadFile(content: string, mimeType: string, fileName: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
