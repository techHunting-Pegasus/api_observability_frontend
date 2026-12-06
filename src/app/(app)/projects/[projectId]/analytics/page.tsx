import { AnalyticsView } from "@/features/analytics/analytics-view";

/**
 * Project analytics page.
 * Why a server file that only renders a client component: when this page was itself
 * "use client", the Next.js 15 production build failed to find it in the React client
 * manifest ("Could not find the module ... page.tsx#default"), so the page crashed.
 */
export default function ProjectAnalyticsPage() {
  return <AnalyticsView />;
}
