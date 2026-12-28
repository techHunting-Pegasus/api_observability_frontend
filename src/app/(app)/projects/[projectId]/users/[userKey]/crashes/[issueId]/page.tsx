"use client";
import { useParams } from "next/navigation";
import { CrashIssueDetail } from "@/features/crashes/crash-issue-detail";

export default function CrashIssuePage() {
  const { projectId, issueId } = useParams<{ projectId: string; issueId: string }>();
  return <CrashIssueDetail projectId={projectId} issueId={issueId} />;
}
