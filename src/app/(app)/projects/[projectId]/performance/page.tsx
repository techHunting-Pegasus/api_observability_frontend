"use client";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { PageHeader } from "@/components/ui/feedback";
import { PerformanceView } from "@/features/performance/performance-view";

export default function ProjectPerformancePage() {
  const { projectId } = useParams<{ projectId: string }>();

  return (
    <>
      <PageHeader title="Performance" subtitle="Memory, CPU, battery and leaks from your app, down to the class, file and line." />
      {/* useSearchParams (the ?tab=) needs a Suspense boundary in Next.js 15. */}
      <Suspense>
        <PerformanceView projectId={projectId} />
      </Suspense>
    </>
  );
}
