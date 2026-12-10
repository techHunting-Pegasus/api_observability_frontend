import { Select } from "@/components/ui/form";
import type { SortParams } from "@/lib/api/analytics";

export type SortKey = "count:desc" | "count:asc" | "name:asc" | "name:desc";

/** The events list can also be sorted by "last seen" time. The backend has no such sort, so the browser does it. */
export type EventSortKey = SortKey | "lastSeen:desc";

interface SortOption<K extends string> {
  value: K;
  label: string;
}

const OPTIONS: SortOption<SortKey>[] = [
  { value: "count:desc", label: "Most events" },
  { value: "count:asc", label: "Fewest events" },
  { value: "name:asc", label: "Name A–Z" },
  { value: "name:desc", label: "Name Z–A" },
];

/** Options for the events list: "Latest first" on top because it is the default there. */
export const EVENT_SORT_OPTIONS: SortOption<EventSortKey>[] = [{ value: "lastSeen:desc", label: "Latest first" }, ...OPTIONS];

export function toSortParams(key: SortKey): SortParams {
  const [sort, order] = key.split(":") as [NonNullable<SortParams["sort"]>, NonNullable<SortParams["order"]>];
  return { sort, order };
}

/** Small sort dropdown. Pass `options` to show a different list (e.g. EVENT_SORT_OPTIONS); defaults to count/name sorts. */
export function SortSelect<K extends string = SortKey>({
  value,
  onChange,
  label = "Sort",
  options = OPTIONS as SortOption<K>[],
}: {
  value: K;
  onChange: (value: K) => void;
  label?: string;
  options?: SortOption<K>[];
}) {
  return (
    <Select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as K)} className="h-8 w-auto text-xs">
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </Select>
  );
}
