"use client";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/feedback";
import { PlayerUserPlaybacks } from "@/features/player-observer/player-user-playbacks";
import { useUserScope } from "@/hooks/use-user-scope";

export default function UserPlayerObserverPage() {
  const { projectId, userRef } = useUserScope();
  if (!userRef) return null;

  return (
    <>
      <PageHeader title="Player Observer" subtitle="Every video this user played: how long it buffered, and what error the player gave." />
      {/* useSearchParams (filters in the URL) needs a Suspense boundary in Next.js 15. */}
      <Suspense>
        <PlayerUserPlaybacks projectId={projectId} userRef={userRef} />
      </Suspense>
    </>
  );
}
