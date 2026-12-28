"use client";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { PageHeader } from "@/components/ui/feedback";
import { UsersView } from "@/features/user-logs/users-view";
import { useAsync } from "@/hooks/use-async";
import { getProjects } from "@/lib/api/projects";

/** A project opens on its users. Everything else is inside a user. */
export default function ProjectUsersPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const projects = useAsync((signal) => getProjects(signal), []);
  const project = projects.data?.find((item) => item.id === projectId);

  return (
    <>
      <PageHeader title={project ? `${project.name} · Users` : "Users"} subtitle="Click a user to see their logs, analytics, crashes, performance and playbacks." />
      {/* useSearchParams (filters in the URL) needs a Suspense boundary in Next.js 15. */}
      <Suspense>
        <UsersView projectId={projectId} />
      </Suspense>
    </>
  );
}
