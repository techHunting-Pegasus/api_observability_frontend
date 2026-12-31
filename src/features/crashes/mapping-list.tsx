import { getMappingFiles } from "@/lib/api/crashes";
import { SymbolFileList } from "./symbol-file-list";

/** Uploaded mapping files of Android builds. The Android twin of DsymList. */
export function MappingList({ projectId }: { projectId: string }) {
  return (
    <SymbolFileList
      projectId={projectId}
      title="Debug symbols (Android mapping files)"
      subtitle="Uploaded automatically by api-observability.gradle after each release build. Crashes of shrunk builds are readable only for builds listed here."
      emptyText="No mapping files uploaded yet. See Docs → Android → Crashlytics."
      load={getMappingFiles}
      renderName={(mapping) => (
        <>
          <span className="font-medium">{mapping.buildKey}</span>
          <span className="ml-2 font-mono text-xs text-ink-soft">{mapping.mapId.slice(0, 16)}</span>
        </>
      )}
    />
  );
}
