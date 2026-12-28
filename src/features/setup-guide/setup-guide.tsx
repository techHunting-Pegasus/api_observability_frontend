"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { useAsync } from "@/hooks/use-async";
import { getProjectApiKey } from "@/lib/api/projects";
import { SDK_BASE_URL } from "@/lib/config";
import { AnalyticsGuide } from "./analytics-guide";
import { CrashesGuide } from "./crashes-guide";
import { API_KEY_PLACEHOLDER, type GuideTab, type GuideValues } from "./guide-snippets";
import { LogsGuide } from "./logs-guide";
import { PerformanceGuide } from "./performance-guide";
import { PlayerGuide } from "./player-guide";
import { ProjectsGuide } from "./projects-guide";
import { ReleasesGuide } from "./releases-guide";
import { SourceGuide } from "./source-guide";
import { UserLogsGuide } from "./user-logs-guide";

const TABS: { value: GuideTab; label: string }[] = [
  { value: "projects", label: "Projects" },
  { value: "logs", label: "Logs" },
  { value: "analytics", label: "Analytics" },
  { value: "crashlytics", label: "Crashlytics" },
  { value: "performance", label: "Performance" },
  { value: "source", label: "Source & AI" },
  { value: "releases", label: "Releases" },
  { value: "player", label: "Player Observer" },
  { value: "userlogs", label: "User logs" },
];

/** Reads ?tab= so a link can open one section directly. Unknown values fall back to Projects. */
export function readGuideTab(value: string | null): GuideTab {
  return TABS.some((tab) => tab.value === value) ? (value as GuideTab) : "projects";
}

/**
 * Step-by-step SDK implementation docs. Opened from a project (?project=<id>),
 * the project's own key and bundle ID are filled into every code sample;
 * otherwise placeholders are shown.
 */
export function SetupGuide() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = readGuideTab(searchParams.get("tab"));
  const projectId = searchParams.get("project");
  // No project → nothing to load; resolve to null so the placeholders are used.
  const apiKey = useAsync((_signal) => (projectId ? getProjectApiKey(projectId) : Promise.resolve(null)), [projectId]);

  const values: GuideValues = {
    apiKey: apiKey.data?.apiKey ?? API_KEY_PLACEHOLDER,
    baseUrl: SDK_BASE_URL,
    projectName: apiKey.data?.project.name ?? "",
    bundleId: apiKey.data?.project.bundleId ?? "your.bundle.id",
  };

  const changeTab = (next: GuideTab) => {
    const query = projectId ? `?project=${projectId}&tab=${next}` : `?tab=${next}`;
    router.replace(`/docs${query}`, { scroll: false });
  };

  return (
    <div className="space-y-4">
      <Segmented label="Docs section" value={tab} onChange={changeTab} options={TABS} />
      {!projectId && (
        <p className="text-xs text-ink-faint">
          Open Docs from inside a project to have its API key filled into the code samples.
        </p>
      )}
      {apiKey.error && (
        <p className="text-xs text-ink-faint">
          Could not load the API key ({apiKey.error.message}). Code samples show {API_KEY_PLACEHOLDER}; copy the key
          from the project Settings.
        </p>
      )}
      <Card bodyClassName="p-5 sm:p-6">
        {tab === "projects" && <ProjectsGuide values={values} />}
        {tab === "logs" && <LogsGuide values={values} />}
        {tab === "analytics" && <AnalyticsGuide values={values} />}
        {tab === "crashlytics" && <CrashesGuide values={values} projectId={projectId} />}
        {tab === "performance" && <PerformanceGuide values={values} projectId={projectId} />}
        {tab === "source" && <SourceGuide values={values} projectId={projectId} />}
        {tab === "releases" && <ReleasesGuide values={values} projectId={projectId} />}
        {tab === "player" && <PlayerGuide values={values} projectId={projectId} />}
        {tab === "userlogs" && <UserLogsGuide projectId={projectId} />}
      </Card>
    </div>
  );
}
