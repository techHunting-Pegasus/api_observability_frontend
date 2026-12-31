"use client";
import { useEffect, useState } from "react";
import { Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/form";
import { useUrlView } from "@/features/player-observer/use-url-view";
import { PlatformSwitch } from "@/components/ui/platform-switch";
import { useAsync } from "@/hooks/use-async";
import { useDebounced } from "@/hooks/use-debounced";
import { getAppUsers } from "@/lib/api/user-logs";
import { formatCount } from "@/lib/utils/format";
import { readUsersListView, writeUsersListView, type UsersView as View } from "@/lib/utils/user-logs";
import type { AppUsersPage } from "@/types";
import { UsersTable } from "./users-table";

/** A project's home: everyone who used the app. Clicking a user opens the dashboard with only their data. */
export function UsersView({ projectId }: { projectId: string }) {
  const [view, setView] = useUrlView(readUsersListView, writeUsersListView);
  const users = useAsync((signal) => getAppUsers(projectId, view, signal), [projectId, view]);

  return (
    <div className="space-y-4">
      <UsersFilters view={view} onChange={(patch) => setView({ ...view, page: 1, ...patch })} />
      {users.error && !users.data ? (
        <ErrorState error={users.error} title="Unable to load users" description="The users list could not be loaded." onRetry={users.reload} />
      ) : !users.data ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
      ) : (
        <UsersResult projectId={projectId} view={view} page={users.data} dimmed={users.loading} onPage={(page) => setView({ ...view, page })} />
      )}
      <p className="text-xs text-ink-faint">
        Location is approximate, found from the IP address.{" "}
        <a href="https://db-ip.com" target="_blank" rel="noreferrer" className="underline hover:text-ink">
          IP Geolocation by DB-IP
        </a>
      </p>
    </div>
  );
}

function UsersFilters({ view, onChange }: { view: View; onChange: (patch: Partial<View>) => void }) {
  const [searchText, setSearchText] = useState(view.q);
  const debounced = useDebounced(searchText.trim(), 300);

  useEffect(() => {
    if (debounced !== view.q) onChange({ q: debounced });
    // Only typing should trigger a search, not URL changes made elsewhere.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <PlatformSwitch value={view.platform} onChange={(platform) => onChange({ platform })} />
      <div className="relative w-full max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ink-faint" />
        <Input
          aria-label="Search users"
          placeholder="User ID, email or device ID"
          className="pl-8"
          value={searchText}
          maxLength={200}
          onChange={(event) => setSearchText(event.target.value)}
        />
      </div>
      <div className="w-56">
        <Select
          aria-label="User type"
          value={view.type ?? ""}
          onChange={(event) => onChange({ type: (event.target.value || null) as View["type"] })}
        >
          <option value="">Logged-in and guests</option>
          <option value="user">Logged-in users</option>
          <option value="guest">Guests</option>
        </Select>
      </div>
    </div>
  );
}

interface UsersResultProps {
  projectId: string;
  view: View;
  page: AppUsersPage;
  dimmed: boolean;
  onPage: (page: number) => void;
}

function UsersResult({ projectId, view, page, dimmed, onPage }: UsersResultProps) {
  const filtered = Boolean(view.q || view.type || view.platform);
  // Records without any ID are not a user, so they never match a search.
  const showUnknown = !view.q && !view.type && view.page === 1;
  const unknownPlatforms = showUnknown ? page.unknownPlatforms : [];

  if (page.items.length === 0 && unknownPlatforms.length === 0) {
    return (
      <EmptyState
        icon={<Users className="h-5 w-5" />}
        title={filtered ? "No user matches this search" : "No users yet"}
        description={
          filtered ? "Try another platform, user ID, email or device ID." : "Open an app that uses the SDK. Its user appears here within a few seconds. To add an iOS or Android app, open Settings → Apps."
        }
      />
    );
  }

  const lastPage = Math.max(1, Math.ceil(page.total / page.pageSize));
  return (
    <>
      <UsersTable projectId={projectId} users={page.items} unknownPlatforms={unknownPlatforms} dimmed={dimmed} />
      {page.total > page.pageSize && (
        <div className="flex items-center justify-end gap-2 text-sm text-ink-soft">
          <span>Page {view.page} of {lastPage} · {formatCount(page.total)} users</span>
          <Button size="sm" disabled={view.page <= 1} onClick={() => onPage(view.page - 1)}>Previous</Button>
          <Button size="sm" disabled={view.page >= lastPage} onClick={() => onPage(view.page + 1)}>Next</Button>
        </div>
      )}
    </>
  );
}
