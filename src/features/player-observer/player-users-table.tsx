import Link from "next/link";
import { userPath } from "@/hooks/use-user-scope";
import { cn } from "@/lib/utils/cn";
import { relativeTime, osText } from "@/lib/utils/format";
import { userLabel, writePlaybacksView } from "@/lib/utils/player-observer";
import type { PlayerRange, PlayerUser } from "@/types";
import { HealthBar, ROW_EDGE, StatusDot } from "./status-dot";

/** One row per user; the left edge takes the colour of their worst playback. */
export function PlayerUsersTable({ projectId, users, range, dimmed }: { projectId: string; users: PlayerUser[]; range: PlayerRange; dimmed: boolean }) {
  const query = writePlaybacksView({ range, status: null });
  return (
    <div className={cn("overflow-x-auto rounded-lg border border-line bg-white transition-opacity", dimmed && "opacity-50")}>
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead className="border-b border-line bg-canvas/60 text-xs text-ink-soft">
          <tr>
            <th className="px-4 py-2.5 font-medium">User</th>
            <th className="px-3 py-2.5 font-medium">Device and app</th>
            <th className="px-3 py-2.5 text-right font-medium">Playbacks</th>
            <th className="px-3 py-2.5 font-medium">Health</th>
            <th className="px-4 py-2.5 font-medium">Last played</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {users.map((user) => (
            <tr key={`${user.platform}:${user.userKey}`} className="hover:bg-canvas/60">
              {/* The colour edge sits on the first cell: borders on <tr> do not render in every browser. */}
              <td className={cn("max-w-xs border-l-4 px-4 py-3", ROW_EDGE[user.worstStatus])}>
                <Link
                  href={`${userPath(projectId, user)}/player${query ? `?${query}` : ""}`}
                  className="flex items-center gap-2 font-medium text-ink hover:underline"
                  title={user.userKey}
                >
                  <StatusDot status={user.worstStatus} />
                  <span className="truncate">{userLabel(user.userKey, user.isGuest)}</span>
                </Link>
              </td>
              <td className="px-3 py-3 text-ink-soft">
                {[user.deviceModel, osText(user.platform, user.osVersion), user.appVersion && `app ${user.appVersion}`].filter(Boolean).join(" · ") || "—"}
              </td>
              <td className="px-3 py-3 text-right tabular-nums">{user.playbacks}</td>
              <td className="px-3 py-3"><HealthBar green={user.green} yellow={user.yellow} red={user.red} /></td>
              <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{relativeTime(user.lastPlayedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
