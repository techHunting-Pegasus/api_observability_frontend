import { Skeleton } from "@/components/ui/feedback";

/**
 * Shown the moment a project tab is clicked, while the next page loads.
 *
 * Every project page is a dynamic route, so opening a tab waits for the server
 * (a cold Vercel function can take seconds). Without this boundary the old page
 * stayed on screen with no sign the click worked. With it, Next.js prefetches
 * this skeleton for the sidebar links and swaps it in instantly on click.
 */
export default function ProjectTabLoading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton className="mb-2 h-4 w-40" />
      <Skeleton className="mb-6 h-7 w-56" />
      <Skeleton className="mb-4 h-24 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
