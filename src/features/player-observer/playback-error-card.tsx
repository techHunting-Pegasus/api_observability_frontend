import { CopyButton } from "@/components/ui/copy-button";
import { rawErrorText } from "@/lib/utils/player-observer";
import type { PlayerError, PlayerErrorExplanation } from "@/types";

/** The player's error in plain words first, then every raw value (nothing hidden). */
export function PlaybackErrorCard({ error, explanation }: { error: PlayerError; explanation: PlayerErrorExplanation | null }) {
  const raw = rawErrorText(error);
  return (
    <section className="rounded-lg border border-red-200 bg-red-50/60 p-4" aria-label="Player error">
      <p className="text-xs font-medium uppercase tracking-wide text-red-600">Player error{error.count > 1 ? ` · ${error.count}×` : ""}</p>
      <h4 className="mt-1 text-base font-semibold text-red-800">{explanation?.title ?? "Player error"}</h4>
      {explanation && (
        <dl className="mt-2 space-y-1.5 text-sm">
          <div>
            <dt className="inline font-medium">What it means: </dt>
            <dd className="inline">{explanation.meaning}</dd>
          </div>
          <div>
            <dt className="inline font-medium">What to check: </dt>
            <dd className="inline">{explanation.check}</dd>
          </div>
        </dl>
      )}
      <div className="mt-3 rounded-md border border-red-100 bg-white">
        <div className="flex items-center justify-between border-b border-red-100 px-3 py-1.5">
          <span className="text-xs text-ink-soft">Raw player data</span>
          <CopyButton text={raw} size="sm" label="Copy" />
        </div>
        <pre className="whitespace-pre-wrap break-all px-3 py-2 font-mono text-xs text-ink">{raw}</pre>
      </div>
    </section>
  );
}
