import { Search } from "lucide-react";
import { Input, Select } from "@/components/ui/form";
import { LOG_LEVELS, LOG_TYPE_LABEL, type LogFilter } from "@/lib/utils/user-logs";
import type { UserLogType } from "@/types";

/** Search box, type and level filters. Shared by the Realtime and the Saved tab. */
export function LogFilterBar({ filter, onChange }: { filter: LogFilter; onChange: (filter: LogFilter) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="search">
      <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ink-faint" aria-hidden />
        <Input
          aria-label="Search log text"
          placeholder="Search in the log text"
          className="pl-8"
          maxLength={200}
          value={filter.q}
          onChange={(event) => onChange({ ...filter, q: event.target.value })}
        />
      </div>
      <div className="w-52">
        <Select
          aria-label="Log type"
          value={filter.type ?? ""}
          onChange={(event) => onChange({ ...filter, type: (event.target.value || null) as LogFilter["type"] })}
        >
          <option value="">All types</option>
          {(Object.keys(LOG_TYPE_LABEL) as UserLogType[]).map((type) => (
            <option key={type} value={type}>{LOG_TYPE_LABEL[type]}</option>
          ))}
        </Select>
      </div>
      <div className="w-52">
        <Select
          aria-label="Log level"
          value={filter.level ?? ""}
          onChange={(event) => onChange({ ...filter, level: (event.target.value || null) as LogFilter["level"] })}
        >
          <option value="">All levels</option>
          {LOG_LEVELS.map((level) => (
            <option key={level} value={level}>{level}</option>
          ))}
        </Select>
      </div>
    </div>
  );
}
