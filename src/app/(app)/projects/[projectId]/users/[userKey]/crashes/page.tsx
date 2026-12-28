"use client";
import { useParams } from "next/navigation";
import { PageHeader } from "@/components/ui/feedback";
import { CrashIssueList } from "@/features/crashes/crash-issue-list";

export default function ProjectCrashesPage() {
  const { projectId } = useParams<{ projectId: string }>();

  return (
    <>
      <PageHeader title="Crashes" subtitle="App crashes grouped into issues. The same bug across builds is one issue." />
      <CrashIssueList projectId={projectId} />
    </>
  );
}
