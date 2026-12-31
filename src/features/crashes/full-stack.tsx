import { CopyButton } from "@/components/ui/copy-button";

/**
 * Android: the whole stack as text, closed by default. The frame list above shows
 * one exception; here are also its causes ("Caused by: ..."), ready to copy.
 */
export function FullStack({ text }: { text: string }) {
  return (
    <details className="mt-3 rounded-md border border-line">
      <summary className="cursor-pointer px-3 py-2 text-xs font-medium text-ink-soft">Full stack as text, with all causes</summary>
      <div className="border-t border-line p-3">
        <CopyButton text={text} />
        <pre className="mt-2 overflow-x-auto font-mono text-xs leading-5">{text}</pre>
      </div>
    </details>
  );
}
