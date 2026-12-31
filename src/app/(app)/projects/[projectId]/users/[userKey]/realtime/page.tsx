"use client";
import { PageHeader } from "@/components/ui/feedback";
import { RealtimeLogs } from "@/features/user-logs/realtime-logs";
import { useUserScope } from "@/hooks/use-user-scope";

export default function UserRealtimeLogsPage() {
  const { projectId, userRef } = useUserScope();
  if (!userRef) return null;

  return (
    <>
      <PageHeader title="Realtime logs" subtitle="Everything this user's app logs right now: print, API calls, player, crashes. Newest on top." />
      <RealtimeLogs projectId={projectId} userRef={userRef} />
    </>
  );
}
