"use client";
import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Segmented } from "@/components/ui/segmented";
import type { PerformanceRange } from "@/lib/utils/performance-format";
import { replaceQueryInPlace } from "@/lib/utils/url";
import type { PerformanceTab } from "@/types";
import { MetricSummary } from "./metric-summary";
import { PerformanceIssueList } from "./performance-issue-list";

const TABS: { value: PerformanceTab; label: string }[] = [
  { value: "memory", label: "Memory" },
  { value: "cpu", label: "CPU" },
  { value: "battery", label: "Battery" },
  { value: "leaks", label: "Leaks" },
];

const RANGES: { value: PerformanceRange; label: string }[] = [
  { value: "24h", label: "24 hours" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
];

/** Reads ?tab= so a tab can be linked to and survives a refresh. */
export function readPerformanceTab(value: string | null): PerformanceTab {
  return TABS.some((tab) => tab.value === value) ? (value as PerformanceTab) : "memory";
}

/**
 * The Performance page: Memory, CPU and Battery show their problems first,
 * then a chart and a per-screen table; Leaks shows only the leaked screens.
 */
export function PerformanceView({ projectId }: { projectId: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = readPerformanceTab(searchParams.get("tab"));
  const [range, setRange] = useState<PerformanceRange>("24h");

  const changeTab = (next: PerformanceTab) => {
    replaceQueryInPlace(pathname, `tab=${next}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Performance section" value={tab} onChange={changeTab} options={TABS} />
        {tab !== "leaks" && <Segmented label="Time range" value={range} onChange={setRange} options={RANGES} />}
      </div>
      {/* Problems first: they carry the class, file and line; the charts are context. */}
      <PerformanceIssueList key={tab} projectId={projectId} tab={tab} />
      {tab !== "leaks" && <MetricSummary projectId={projectId} metric={tab} range={range} />}
    </div>
  );
}
