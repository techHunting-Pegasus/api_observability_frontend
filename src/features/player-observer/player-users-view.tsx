"use client";
import { useEffect, useState } from "react";
import { Clapperboard, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/form";
import { Segmented } from "@/components/ui/segmented";
import { useAsync, type AsyncState } from "@/hooks/use-async";
import { useDebounced } from "@/hooks/use-debounced";
import { getPlayerSummary, getPlayerUsers } from "@/lib/api/player-observer";
import { formatCount } from "@/lib/utils/format";
import { readUsersView, writeUsersView, type PlayerUsersView } from "@/lib/utils/player-observer";
import type { PlayerRange, PlayerUsersPage } from "@/types";
import { PlayerTotals, TopProblems } from "./player-summary-strip";
import { PlayerUsersTable } from "./player-users-table";
import { useUrlView } from "./use-url-view";

export const RANGE_OPTIONS: { value: PlayerRange; label: string }[] = [
  { value: "24h", label: "24 hours" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
];

/** Player Observer home: totals, top problems, and the searchable users list. */
export function PlayerUsersView({ projectId }: { projectId: string }) {
  const [view, setView] = useUrlView(readUsersView, writeUsersView);
  // Any filter change goes back to page 1.
  const change = (patch: Partial<PlayerUsersView>) => setView({ ...view, page: 1, ...patch });
  const { searchText, setSearchText } = useSearchBox(view.q, (q) => change({ q }));

  const summary = useAsync((signal) => getPlayerSummary(projectId, view.range, signal), [projectId, view.range]);
  const users = useAsync(
    (signal) => getPlayerUsers(projectId, { range: view.range, q: view.q, status: view.status, type: view.type, page: view.page }, signal),
    [projectId, view.range, view.q, view.status, view.type, view.page],
  );
  const searchHref = (q: string) => `/projects/${projectId}/player?${writeUsersView({ ...view, q, page: 1 })}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ink-faint" />
          <Input
            aria-label="Search users"
            placeholder="User ID, device ID, content ID or title"
            className="pl-8"
            value={searchText}
            maxLength={200}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </div>
        <Segmented label="Time range" value={view.range} onChange={(range) => change({ range })} options={RANGE_OPTIONS} />
      </div>

      {summary.error && !summary.data ? (
        <ErrorState compact error={summary.error} title="Unable to load totals" description="The player totals could not be loaded." onRetry={summary.reload} />
      ) : (
        <PlayerTotals summary={summary.data} />
      )}
      {summary.data && <TopProblems summary={summary.data} searchHref={searchHref} />}

      <UserFilters view={view} onChange={change} />
      <UsersResult projectId={projectId} view={view} users={users} onPage={(page) => setView({ ...view, page })} />
    </div>
  );
}

/** Typed text shows at once; the URL (and the request) changes only after typing pauses. */
function useSearchBox(urlValue: string, onSearch: (q: string) => void) {
  const [searchText, setSearchText] = useState(urlValue);
  const debounced = useDebounced(searchText.trim(), 300);
  useEffect(() => {
    if (debounced !== urlValue) onSearch(debounced);
    // Only typing should trigger a search, not URL changes made elsewhere.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  // Back/forward or a "top problems" link changes the URL: keep the box in sync.
  useEffect(() => {
    setSearchText((current) => (current.trim() === urlValue ? current : urlValue));
  }, [urlValue]);
  return { searchText, setSearchText };
}

function UserFilters({ view, onChange }: { view: PlayerUsersView; onChange: (patch: Partial<PlayerUsersView>) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <div className="w-60">
      <Select aria-label="Status" value={view.status ?? ""} onChange={(e) => onChange({ status: (e.target.value || null) as PlayerUsersView["status"] })}>
        <option value="">All statuses</option>
        <option value="red">Has a player error</option>
        <option value="yellow">Long buffering (no error)</option>
        <option value="green">All normal</option>
      </Select>
      </div>
      <div className="w-60">
      <Select aria-label="User type" value={view.type ?? ""} onChange={(e) => onChange({ type: (e.target.value || null) as PlayerUsersView["type"] })}>
        <option value="">Logged-in and guests</option>
        <option value="user">Logged-in users</option>
        <option value="guest">Guests (device ID)</option>
      </Select>
      </div>
    </div>
  );
}

function UsersResult({ projectId, view, users, onPage }: {
  projectId: string;
  view: PlayerUsersView;
  users: AsyncState<PlayerUsersPage>;
  onPage: (page: number) => void;
}) {
  if (users.error && !users.data) {
    return <ErrorState error={users.error} title="Unable to load users" description="The users list could not be loaded." onRetry={users.reload} />;
  }
  if (!users.data) {
    return <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>;
  }
  if (users.data.items.length === 0) {
    const filtered = Boolean(view.q || view.status || view.type);
    return (
      <EmptyState
        icon={<Clapperboard className="h-5 w-5" />}
        title={filtered ? "No user matches these filters" : "No playbacks yet"}
        description={
          filtered
            ? "Try another user ID, device ID, content ID or title, or clear the filters."
            : "Play a video in an app that uses APIObservabilityKit. Each playback appears here when it ends (or on the next launch)."
        }
      />
    );
  }
  const lastPage = Math.max(1, Math.ceil(users.data.total / users.data.pageSize));
  return (
    <>
      <PlayerUsersTable projectId={projectId} users={users.data.items} range={view.range} dimmed={users.loading} />
      {users.data.total > users.data.pageSize && (
        <div className="flex items-center justify-end gap-2 text-sm text-ink-soft">
          <span>Page {view.page} of {lastPage} · {formatCount(users.data.total)} users</span>
          <Button size="sm" disabled={view.page <= 1} onClick={() => onPage(view.page - 1)}>Previous</Button>
          <Button size="sm" disabled={view.page >= lastPage} onClick={() => onPage(view.page + 1)}>Next</Button>
        </div>
      )}
    </>
  );
}
