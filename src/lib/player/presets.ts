import { z } from "zod";
import type { PlayerPreset, StreamInput } from "@/types/player";

/**
 * Saved streams live only in this browser's localStorage (by design: nothing
 * about the analyzer is uploaded). Versioned key so the shape can change later.
 */
export const PRESETS_STORAGE_KEY = "playerAnalyzer.presets.v1";
export const MAX_PRESETS = 50;

const presetSchema = z.object({
  id: z.string(),
  name: z.string(),
  savedAt: z.string(),
  input: z.object({
    mode: z.enum(["free", "drm"]),
    streamUrl: z.string(),
    drm: z.object({
      system: z.enum(["auto", "widevine", "playready", "fairplay"]),
      licenseUrl: z.string(),
      certificateUrl: z.string(),
      headersText: z.string(),
      fairPlayRequestFormat: z.enum(["raw", "spc-form", "json"]),
    }),
  }),
});

/** Reads presets from stored JSON. Corrupt or old-shape items are skipped, never thrown. */
export function parsePresets(raw: string | null): PlayerPreset[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.flatMap((item) => {
    const result = presetSchema.safeParse(item);
    return result.success ? [result.data] : [];
  });
}

/** Adds or replaces (same name, case-insensitive) a preset; newest first, capped. */
export function upsertPreset(presets: PlayerPreset[], name: string, input: StreamInput, now: Date, id: string): PlayerPreset[] {
  const cleanName = name.trim();
  const others = presets.filter((preset) => preset.name.toLowerCase() !== cleanName.toLowerCase());
  const preset: PlayerPreset = { id, name: cleanName, input, savedAt: now.toISOString() };
  return [preset, ...others].slice(0, MAX_PRESETS);
}

export function loadPresets(): PlayerPreset[] {
  try {
    return parsePresets(window.localStorage.getItem(PRESETS_STORAGE_KEY));
  } catch {
    // localStorage can throw in private mode or when disabled.
    return [];
  }
}

/** Returns false if the browser refused to store (quota, private mode). */
export function savePresets(presets: PlayerPreset[]): boolean {
  try {
    window.localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(presets));
    return true;
  } catch {
    return false;
  }
}
