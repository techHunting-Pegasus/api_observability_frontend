"use client";
import { PageHeader } from "@/components/ui/feedback";
import { DebugView } from "@/features/debug/debug-view";
import { DebugToggle } from "@/features/user-logs/debug-toggle";
import { useUserScope } from "@/hooks/use-user-scope";
import { UNKNOWN_USER_KEY } from "@/lib/utils/user-logs";

export default function UserDebugPage() {
  const { projectId, userRef } = useUserScope();
  if (!userRef) return null;

  return (
    <>
      <PageHeader title="Debug view" subtitle="Live events from this user's devices. Newest events appear at the top." />
      {userRef.userKey !== UNKNOWN_USER_KEY && <DebugToggle projectId={projectId} userRef={userRef} />}
      <DebugView projectId={projectId} userRef={userRef} />
    </>
  );
}
