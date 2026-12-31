import { getDsyms } from "@/lib/api/crashes";
import { SymbolFileList } from "./symbol-file-list";

/** Uploaded dSYMs, so a developer can check that a build's symbols arrived. */
export function DsymList({ projectId }: { projectId: string }) {
  return (
    <SymbolFileList
      projectId={projectId}
      title="Debug symbols (dSYM)"
      subtitle="Uploaded automatically by the Xcode build phase (scripts/run-dsym-upload). Crash stacks are readable only for builds listed here."
      emptyText={'No dSYMs uploaded yet. See the SDK README, section "Readable crash stacks".'}
      load={getDsyms}
      renderName={(dsym) => (
        <>
          <span className="font-medium">{dsym.binaryName}</span>
          <span className="ml-2 font-mono text-xs text-ink-soft">{dsym.uuid}</span>
          <span className="ml-2 text-xs text-ink-faint">{dsym.arch}</span>
        </>
      )}
    />
  );
}
