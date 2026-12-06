import type { FixSuggestion } from "@/types";

const CONFIDENCE_LABELS: Record<FixSuggestion["answer"]["confidence"], string> = {
  low: "Low confidence",
  medium: "Medium confidence",
  high: "High confidence",
};

/** "High confidence" etc. for the badge. */
export function confidenceLabel(confidence: FixSuggestion["answer"]["confidence"]): string {
  return CONFIDENCE_LABELS[confidence] ?? "Unknown confidence";
}

/** Minutes left before "Ask again" may call the AI again (0 = now). */
export function minutesUntilRefresh(refreshAvailableAt: string, now: number = Date.now()): number {
  const left = new Date(refreshAvailableAt).getTime() - now;
  return left > 0 ? Math.ceil(left / 60_000) : 0;
}
