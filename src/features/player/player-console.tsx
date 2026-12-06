"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { Segmented } from "@/components/ui/segmented";
import { countByLevel, filterEntries, MAX_VISIBLE_ROWS, type LevelFilter } from "@/lib/player/console-filter";
import { buildExport, downloadFile, type ExportFormat } from "@/lib/player/export-logs";
import type { LogStore } from "@/lib/player/log-store";
import { cn } from "@/lib/utils/cn";
import type { Capabilities, LogCategory, LogLevel, PlayerLogEntry, StreamInput } from "@/types/player";
import { useLogEntries } from "./use-player-analyzer";

const LEVEL_STYLE: Record<LogLevel, string> = {
  debug: "text-slate-400",
  info: "text-slate-100",
  warn: "text-amber-300",
  error: "text-red-400",
};
const CATEGORIES: Array<LogCategory | "all"> = ["all", "env", "player", "network", "drm", "media", "abr"];

function formatTime(time: number): string {
  const date = new Date(time);
  return `${date.toLocaleTimeString("en-GB", { hour12: false })}.${String(date.getMilliseconds()).padStart(3, "0")}`;
}

function ConsoleRow({ entry }: { entry: PlayerLogEntry }) {
  return (
    <div className={cn("whitespace-pre-wrap break-all px-3 py-0.5", LEVEL_STYLE[entry.level])}>
      <span className="text-slate-500">{formatTime(entry.time)}</span> <span className="text-slate-500">[{entry.category}]</span> {entry.message}
      {entry.data && <span className="text-slate-500"> {JSON.stringify(entry.data)}</span>}
    </div>
  );
}

/** Live, filterable log with export. Entries come from the in-memory LogStore only. */
export function PlayerConsole({ store, capabilities, input }: { store: LogStore; capabilities: Capabilities | null; input: StreamInput | null }) {
  const entries = useLogEntries(store);
  const [level, setLevel] = useState<LevelFilter>("info");
  const [category, setCategory] = useState<LogCategory | "all">("all");
  const [search, setSearch] = useState("");
  const [follow, setFollow] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { rows, matched } = useMemo(() => filterEntries(entries, { level, category, search }), [entries, level, category, search]);
  const counts = useMemo(() => countByLevel(entries), [entries]);

  useEffect(() => {
    if (follow && scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [rows, follow]);

  function exportAs(format: ExportFormat) {
    const file = buildExport(format, { entries, capabilities, input, droppedCount: store.getDroppedCount(), exportedAt: new Date() });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    downloadFile(file.content, file.mimeType, `player-log-${stamp}.${file.extension}`);
  }

  return (
    <div className="rounded-lg border border-line bg-white">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
        <Segmented
          label="Level"
          value={level}
          onChange={setLevel}
          options={[
            { value: "all", label: `All ${entries.length}` },
            { value: "info", label: "Info+" },
            { value: "warn", label: `Warn ${counts.warn}` },
            { value: "error", label: `Error ${counts.error}` },
          ]}
        />
        <Select aria-label="Category" className="h-8 w-32 text-xs" value={category} onChange={(event) => setCategory(event.target.value as LogCategory | "all")}>
          {CATEGORIES.map((name) => (
            <option key={name} value={name}>
              {name === "all" ? "All categories" : name}
            </option>
          ))}
        </Select>
        <Input aria-label="Search logs" placeholder="Search…" className="h-8 w-40 text-xs" value={search} onChange={(event) => setSearch(event.target.value)} />
        <label className="flex items-center gap-1.5 text-xs text-ink-soft">
          <input type="checkbox" checked={follow} onChange={(event) => setFollow(event.target.checked)} /> Auto-scroll
        </label>
        <div className="ml-auto flex flex-wrap gap-1.5">
          <Button size="sm" onClick={() => exportAs("json")} disabled={entries.length === 0}>
            <Download className="h-3.5 w-3.5" /> JSON
          </Button>
          <Button size="sm" onClick={() => exportAs("txt")} disabled={entries.length === 0}>
            <Download className="h-3.5 w-3.5" /> TXT
          </Button>
          <Button size="sm" onClick={() => exportAs("har")} disabled={entries.length === 0} title="Network requests as a HAR file">
            <Download className="h-3.5 w-3.5" /> HAR
          </Button>
          <Button size="sm" variant="ghost" onClick={() => store.clear()} aria-label="Clear logs">
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </Button>
        </div>
      </div>
      <div ref={scrollRef} className="h-96 overflow-y-auto bg-slate-900 py-2 font-mono text-xs leading-5" role="log" aria-live="polite" aria-label="Player console">
        {rows.length === 0 ? <p className="px-3 text-slate-500">No logs yet. Press Play to start.</p> : rows.map((entry) => <ConsoleRow key={entry.id} entry={entry} />)}
      </div>
      <p className="border-t border-line px-3 py-1.5 text-[11px] text-ink-faint">
        {matched > MAX_VISIBLE_ROWS ? `Showing the newest ${MAX_VISIBLE_ROWS.toLocaleString("en-US")} of ${matched.toLocaleString("en-US")} matching. ` : ""}
        {store.getDroppedCount() > 0 ? `${store.getDroppedCount().toLocaleString("en-US")} older entries dropped (limit 5,000). ` : ""}
        Logs stay in this browser tab only. Tokens and auth headers are masked.
      </p>
    </div>
  );
}
