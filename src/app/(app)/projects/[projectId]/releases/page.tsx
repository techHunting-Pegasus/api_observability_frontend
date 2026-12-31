"use client";
import { useParams } from "next/navigation";
import { PageHeader } from "@/components/ui/feedback";
import { ReleaseList } from "@/features/releases/release-list";

export default function ProjectReleasesPage() {
  const { projectId } = useParams<{ projectId: string }>();

  return (
    <>
      <PageHeader
        title="Releases"
        subtitle="Every release build (Xcode Archive or Android release) of this project: version and build, the commit it came from, who made that commit, and when it was archived and uploaded."
      />
      <ReleaseList projectId={projectId} />
    </>
  );
}
