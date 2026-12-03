import type { ReactNode } from "react";
import { CopyButton } from "@/components/ui/copy-button";

/** One numbered step of a setup guide. */
export function GuideStep({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand">
        {number}
      </span>
      <div className="min-w-0 flex-1 space-y-3 pb-2">
        <h3 className="pt-0.5 text-sm font-semibold">{title}</h3>
        <div className="space-y-3 text-sm leading-6 text-ink-soft">{children}</div>
      </div>
    </li>
  );
}

/** A code sample with a Copy button. `label` says which file or tool it goes in. */
export function CodeBlock({ code, label }: { code: string; label?: string }) {
  return (
    <div className="overflow-hidden rounded-md border border-line bg-[#0f172a]">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-1.5">
        <span className="truncate font-mono text-[11px] text-slate-300">{label ?? "code"}</span>
        <CopyButton text={code} variant="ghost" className="h-7 text-slate-200 hover:bg-white/10" />
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-xs leading-5 text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/** Highlighted tip or warning inside a step. */
export function Callout({ tone = "info", children }: { tone?: "info" | "warning"; children: ReactNode }) {
  const styles =
    tone === "warning" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-sky-200 bg-sky-50 text-sky-900";
  return <div className={`rounded-md border px-3 py-2 text-xs leading-5 ${styles}`}>{children}</div>;
}

/** Inline code, e.g. a file name or a build setting. */
export function Mono({ children }: { children: ReactNode }) {
  return <code className="rounded bg-canvas px-1 py-0.5 font-mono text-[12px] text-ink">{children}</code>;
}
