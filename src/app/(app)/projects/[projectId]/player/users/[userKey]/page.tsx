"use client";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { PageHeader } from "@/components/ui/feedback";
import { PlayerUserPlaybacks } from "@/features/player-observer/player-user-playbacks";

export default function PlayerUserPage() {
  const params = useParams<{ projectId: string; userKey: string }>();
  // Route params arrive URL-encoded ("priya%40example"); show and query the real key.
  const userKey = decodeURIComponent(params.userKey);

  return (
    <>
      <PageHeader title={userKey} subtitle="Video playbacks of this user, newest first." />
      <Suspense>
        <PlayerUserPlaybacks projectId={params.projectId} userKey={userKey} />
      </Suspense>
    </>
  );
}
