"use client";
import { useParams } from "next/navigation";
import { PerformanceIssueDetail } from "@/features/performance/performance-issue-detail";

export default function PerformanceIssuePage() {
  const { projectId, issueId } = useParams<{ projectId: string; issueId: string }>();
  return <PerformanceIssueDetail projectId={projectId} issueId={issueId} />;
}
