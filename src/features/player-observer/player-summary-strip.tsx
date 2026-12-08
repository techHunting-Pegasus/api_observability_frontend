"use client";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { formatCount } from "@/lib/utils/format";
import type { PlayerSummary } from "@/types";

function percent(part: number, total: number): string {
  return total > 0 ? `${Math.round((part / total) * 100)}%` : "0%";
}

/** Totals for the range: playbacks, users, and how many were red or yellow. */
export function PlayerTotals({ summary }: { summary: PlayerSummary | null }) {
  if (!summary) return <Skeleton className="h-16 w-full" />;
  const tiles = [
    { label: "Playbacks", value: formatCount(summary.playbacks) },
    { label: "Users", value: formatCount(summary.users) },
    { label: "Player errors", value: percent(summary.red, summary.playbacks), tone: "text-red-600" },
    { label: "Long buffering", value: percent(summary.yellow, summary.playbacks), tone: "text-amber-600" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.label} className="rounded-lg border border-line bg-white px-4 py-3">
          <p className="text-xs text-ink-soft">{tile.label}</p>
          <p className={`mt-1 text-xl font-semibold tabular-nums ${tile.tone ?? ""}`}>{tile.value}</p>
        </div>
      ))}
    </div>
  );
}

/** The most common errors and the worst contents. A content links to the users who played it. */
export function TopProblems({ summary, searchHref }: { summary: PlayerSummary; searchHref: (q: string) => string }) {
  if (summary.topErrors.length === 0 && summary.topContents.length === 0) return null;
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Card title="Most common errors" bodyClassName="p-0">
        {summary.topErrors.length === 0 ? (
          <p className="p-4 text-sm text-ink-soft">No player errors in this range.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {summary.topErrors.map((error) => (
              <li key={error.title} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="min-w-0 truncate text-red-700">{error.title}</span>
                <span className="whitespace-nowrap text-xs tabular-nums text-ink-soft">
                  {error.playbacks} playbacks · {error.users} users
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Contents with the most problems" bodyClassName="p-0">
        <ul className="divide-y divide-line text-sm">
          {summary.topContents.map((content) => (
            <li key={content.contentKey} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <Link href={searchHref(content.contentId ?? content.title ?? content.contentKey)} className="min-w-0 truncate font-medium hover:underline">
                {content.title ?? content.contentId ?? content.contentKey}
              </Link>
              <span className="whitespace-nowrap text-xs tabular-nums text-ink-soft">
                {content.red} error · {content.yellow} slow · of {content.playbacks}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
