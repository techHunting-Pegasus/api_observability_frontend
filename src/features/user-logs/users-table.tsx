import Link from "next/link";
import { userPath } from "@/hooks/use-user-scope";
import { PlatformBadge } from "@/components/ui/platform-badge";
import type { Platform } from "@/lib/platforms";
import { cn } from "@/lib/utils/cn";
import { formatDateTime, relativeTime } from "@/lib/utils/format";
import { UNKNOWN_USER_KEY, deviceText, locationText } from "@/lib/utils/user-logs";
import type { AppUser } from "@/types";

interface Props {
  projectId: string;
  users: AppUser[];
  /** Adds a last row per platform for old records that have neither a user ID nor a device ID. */
  unknownPlatforms: Platform[];
  dimmed: boolean;
}

/** One row per user: who, email, IP, place, device and when they were last seen. */
export function UsersTable({ projectId, users, unknownPlatforms, dimmed }: Props) {
  return (
    <div className={cn("overflow-x-auto rounded-lg border border-line bg-white transition-opacity", dimmed && "opacity-50")}>
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead className="border-b border-line bg-canvas/60 text-xs text-ink-soft">
          <tr>
            <th className="px-4 py-2.5 font-medium">User</th>
            <th className="px-3 py-2.5 font-medium">Platform</th>
            <th className="px-3 py-2.5 font-medium">Email</th>
            <th className="px-3 py-2.5 font-medium">IP address</th>
            <th className="px-3 py-2.5 font-medium">Location</th>
            <th className="px-3 py-2.5 font-medium">Device and app</th>
            <th className="px-4 py-2.5 font-medium">Last seen</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {users.map((user) => (
            <UserRow key={`${user.platform}:${user.userKey}`} projectId={projectId} user={user} />
          ))}
          {unknownPlatforms.map((platform) => (
            <tr key={platform} className="hover:bg-canvas/60">
              <td className="px-4 py-3">
                <Link href={userPath(projectId, { userKey: UNKNOWN_USER_KEY, platform })} className="font-medium text-ink hover:underline">
                  Unknown
                </Link>
              </td>
              <td className="px-3 py-3"><PlatformBadge platform={platform} /></td>
              <td colSpan={5} className="px-3 py-3 text-ink-soft">
                Older records that carry neither a user ID nor a device ID
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function UserRow({ projectId, user }: { projectId: string; user: AppUser }) {
  return (
    <tr className="hover:bg-canvas/60">
      <td className="max-w-[260px] px-4 py-3">
        <Link href={userPath(projectId, user)} className="block hover:underline" title={user.userKey}>
          <span className="flex items-center gap-2 font-medium text-ink">
            <span className="truncate">{user.isGuest ? "Guest" : user.userKey}</span>
            {user.debugEnabled && <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-700">Debug</span>}
          </span>
          {user.isGuest && <span className="block truncate font-mono text-xs text-ink-soft">{user.userKey}</span>}
        </Link>
      </td>
      <td className="px-3 py-3"><PlatformBadge platform={user.platform} /></td>
      <td className="max-w-[220px] truncate px-3 py-3 text-ink-soft">{user.email ?? "—"}</td>
      <td className="px-3 py-3 font-mono text-xs text-ink-soft">{user.lastIp ?? "—"}</td>
      <td className="px-3 py-3 text-ink-soft">{locationText(user)}</td>
      <td className="px-3 py-3 text-ink-soft">{deviceText(user)}</td>
      <td className="whitespace-nowrap px-4 py-3 text-ink-soft" title={formatDateTime(user.lastSeenAt)}>
        {relativeTime(user.lastSeenAt)}
      </td>
    </tr>
  );
}
