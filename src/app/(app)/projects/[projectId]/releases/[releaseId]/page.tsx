"use client";
import { useParams } from "next/navigation";
import { ReleaseDetail } from "@/features/releases/release-detail";

export default function ReleasePage() {
  const { projectId, releaseId } = useParams<{ projectId: string; releaseId: string }>();
  return <ReleaseDetail projectId={projectId} releaseId={releaseId} />;
}
