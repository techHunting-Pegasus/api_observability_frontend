"use client";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PlatformBadge } from "@/components/ui/platform-badge";
import { Skeleton } from "@/components/ui/feedback";
import { useAsync } from "@/hooks/use-async";
import { useUserScope, userPath } from "@/hooks/use-user-scope";
import { getAppUser } from "@/lib/api/user-logs";
import { platformLabel } from "@/lib/utils/format";
import { UNKNOWN_USER_KEY, deviceText, locationText } from "@/lib/utils/user-logs";
import type { AppUser } from "@/types";

/** Shown above every tab of a user's dashboard, so it is always clear whose data is on screen. */
export function UserHeader() {
  const { projectId, userRef } = useUserScope();
  const userKey = userRef?.userKey ?? "";
  const isUnknown = userKey === UNKNOWN_USER_KEY;
  // "Unknown" is a group of records, not a stored user, so there is nothing to load for it.
  const user = useAsync(async (signal) => (isUnknown || !userRef ? null : getAppUser(projectId, userRef, signal)), [projectId, userRef]);

  return (
    <div className="mb-6 rounded-lg border border-line bg-white px-4 py-3">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-ink-soft">
        <Link href={`/projects/${projectId}`} className="hover:text-ink hover:underline">
          Users
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="truncate font-mono text-ink">{isUnknown ? "Unknown" : userKey}</span>
        {userRef && <PlatformBadge platform={userRef.platform} className="ml-1" />}
        {user.data?.otherPlatforms?.map((platform) => (
          <Link key={platform} href={userPath(projectId, { userKey, platform })} className="ml-2 text-brand hover:underline">
            Same user ID on {platformLabel(platform)}
          </Link>
        ))}
      </nav>
      {isUnknown ? (
        <p className="mt-2 text-sm text-ink-soft">Older records that carry neither a user ID nor a device ID.</p>
      ) : user.error ? (
        <p role="alert" className="mt-2 text-sm text-red-600">Could not load this user&apos;s details. {user.error.message}</p>
      ) : !user.data ? (
        <Skeleton className="mt-2 h-9 w-full" />
      ) : (
        <UserFacts user={user.data} />
      )}
    </div>
  );
}

function UserFacts({ user }: { user: AppUser }) {
  const facts = [
    { label: user.isGuest ? "Guest (device ID)" : "User ID", value: user.userKey },
    { label: "Email", value: user.email ?? "—" },
    { label: "IP address", value: user.lastIp ?? "—" },
    { label: "Location", value: locationText(user) },
    { label: "Device", value: deviceText(user) },
  ];
  return (
    <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2 text-sm">
      {facts.map((fact) => (
        <div key={fact.label} className="min-w-0">
          <dt className="text-xs text-ink-faint">{fact.label}</dt>
          <dd className="break-all">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
