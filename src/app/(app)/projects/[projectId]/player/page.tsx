"use client";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { PageHeader } from "@/components/ui/feedback";
import { PlayerUsersView } from "@/features/player-observer/player-users-view";

export default function ProjectPlayerObserverPage() {
  const { projectId } = useParams<{ projectId: string }>();

  return (
    <>
      <PageHeader
        title="Player Observer"
        subtitle="Every video playback per user: what played, how long it buffered, and what error the player gave."
      />
      {/* useSearchParams (filters in the URL) needs a Suspense boundary in Next.js 15. */}
      <Suspense>
        <PlayerUsersView projectId={projectId} />
      </Suspense>
    </>
  );
}
