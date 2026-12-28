"use client";
import { PageHeader } from "@/components/ui/feedback";
import { SavedLogs } from "@/features/user-logs/saved-logs";
import { useUserScope } from "@/hooks/use-user-scope";

export default function UserSavedLogsPage() {
  const { projectId, userKey = "" } = useUserScope();

  return (
    <>
      <PageHeader title="Saved logs" subtitle="This user's log lines of the last 7 days." />
      <SavedLogs projectId={projectId} userKey={userKey} />
    </>
  );
}
