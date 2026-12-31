"use client";
import { Suspense } from "react";
import { PageHeader, Skeleton } from "@/components/ui/feedback";
import { SetupGuide } from "@/features/setup-guide/setup-guide";

/** Implementation docs, opened from the "Docs" button in the top bar. */
export default function DocsPage() {
  return (
    <>
      <PageHeader title="Docs" subtitle="How to add the SDK to your iOS or Android app, step by step for each feature." />
      {/* useSearchParams needs a Suspense boundary in the App Router. */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <SetupGuide />
      </Suspense>
    </>
  );
}
