"use client";
import type { ReactNode } from "react";
import { Search, Timer } from "lucide-react";
import { Input, Select } from "@/components/ui/form";
import { cn } from "@/lib/utils/cn";
import { STATUS_FILTER_LABELS } from "@/lib/utils/logs-health";
import type { LogSortOrder, LogStatusFilter, LogsPageFilters } from "@/types";

interface Props {
  filters: LogsPageFilters;
  /** What is typed in the box right now (the search itself is debounced by the page). */
  searchText: string;
  onSearchText: (text: string) => void;
  onChange: (filters: LogsPageFilters) => void;
}

const STATUS_OPTIONS = Object.keys(STATUS_FILTER_LABELS) as LogStatusFilter[];

function Chip({ active, onClick, children, title }: { active: boolean; onClick: () => void; children: ReactNode; title?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      title={title}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-medium transition-colors",
        active ? "border-brand bg-brand-soft text-brand" : "border-line-strong bg-white text-ink-soft hover:bg-canvas",
      )}
    >
      {children}
    </button>
  );
}

/**
 * Search box, sort order and one-click status chips for the log list.
 * All filtering happens on the server, so it covers every log, not just the loaded page.
 */
export function LogFilters({ filters, searchText, onSearchText, onChange }: Props) {
  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="search">
        <div className="relative min-w-[220px] flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ink-faint" aria-hidden />
          <Input
            aria-label="Search logs"
            placeholder="Search URL, request ID, user ID or email..."
            value={searchText}
            onChange={(e) => onSearchText(e.target.value)}
            className="pl-8"
          />
        </div>
        {/* Wrapper sets the width: the shared input style is full width. */}
        <div className="ml-auto w-40">
          <Select aria-label="Sort order" value={filters.order} onChange={(e) => onChange({ ...filters, order: e.target.value as LogSortOrder })}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by status">
        <Chip active={filters.status === null} onClick={() => onChange({ ...filters, status: null })}>
          All statuses
        </Chip>
        {STATUS_OPTIONS.map((status) => (
          <Chip key={status} active={filters.status === status} onClick={() => onChange({ ...filters, status: filters.status === status ? null : status })}>
            {STATUS_FILTER_LABELS[status]}
          </Chip>
        ))}
        <span className="mx-1 hidden h-5 w-px bg-line-strong sm:block" aria-hidden />
        <Chip active={filters.slowOnly} onClick={() => onChange({ ...filters, slowOnly: !filters.slowOnly })} title="Requests that took 1 second or longer">
          <Timer className="h-3.5 w-3.5" aria-hidden /> Slow (≥ 1s)
        </Chip>
      </div>
    </div>
  );
}
