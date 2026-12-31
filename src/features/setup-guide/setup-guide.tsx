"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { useAsync } from "@/hooks/use-async";
import { getProjectApiKey, getProjectApps } from "@/lib/api/projects";
import { SDK_BASE_URL } from "@/lib/config";
import { DEFAULT_PLATFORM, isPlatform, PLATFORMS, type Platform } from "@/lib/platforms";
import { platformLabel } from "@/lib/utils/format";
import { AnalyticsGuide } from "./analytics-guide";
import { AndroidGuide } from "./android/android-guide";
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

const PLATFORM_OPTIONS = PLATFORMS.map((platform) => ({ value: platform, label: platformLabel(platform) }));

/** Used in the samples when Docs was opened without a project. */
const APP_ID_PLACEHOLDER: Record<Platform, string> = { ios: "your.bundle.id", android: "your.package.name" };

/** The platform to show when the link names none: the project's own, iOS when it has both or none. */
async function findPlatform(projectId: string): Promise<Platform> {
  const apps = await getProjectApps(projectId);
  const hasDefault = apps.some((app) => app.platform === DEFAULT_PLATFORM);
  return hasDefault ? DEFAULT_PLATFORM : (apps[0]?.platform ?? DEFAULT_PLATFORM);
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
  const platformParam = searchParams.get("platform");
  const chosenPlatform = isPlatform(platformParam) ? platformParam : null;
  // Without a project there is nothing to load: null keeps the default.
  const ownPlatform = useAsync(
    (_signal) => (projectId && !chosenPlatform ? findPlatform(projectId) : Promise.resolve(null)),
    [projectId, chosenPlatform],
  );
  const platform = chosenPlatform ?? ownPlatform.data ?? DEFAULT_PLATFORM;
  const isPlatformKnown = chosenPlatform !== null || !ownPlatform.loading;
  // No project → nothing to load; resolve to null so the placeholders are used.
  const apiKey = useAsync(
    (_signal) => (projectId && isPlatformKnown ? getProjectApiKey(projectId, platform) : Promise.resolve(null)),
    [projectId, platform, isPlatformKnown],
  );

  const values: GuideValues = {
    apiKey: apiKey.data?.apiKey ?? API_KEY_PLACEHOLDER,
    baseUrl: SDK_BASE_URL,
    projectName: apiKey.data?.project.name ?? "",
    bundleId: apiKey.data?.project.bundleId ?? APP_ID_PLACEHOLDER[platform],
  };

  const open = (next: { tab?: GuideTab; platform?: Platform }) => {
    const query = new URLSearchParams({ platform: next.platform ?? platform, tab: next.tab ?? tab });
    if (projectId) query.set("project", projectId);
    router.replace(`/docs?${query}`, { scroll: false });
  };

  return (
    <div className="space-y-4">
      <Segmented label="Platform" value={platform} onChange={(next) => open({ platform: next })} options={PLATFORM_OPTIONS} />
      <Segmented label="Docs section" value={tab} onChange={(next) => open({ tab: next })} options={TABS} />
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
        {platform === "android" ? (
          <AndroidGuide tab={tab} values={values} projectId={projectId} />
        ) : (
          <IosGuide tab={tab} values={values} projectId={projectId} />
        )}
      </Card>
    </div>
  );
}

/** The iOS half of the Docs page. */
function IosGuide({ tab, values, projectId }: { tab: GuideTab; values: GuideValues; projectId: string | null }) {
  return (
    <>
      {tab === "projects" && <ProjectsGuide values={values} />}
      {tab === "logs" && <LogsGuide values={values} />}
      {tab === "analytics" && <AnalyticsGuide values={values} />}
      {tab === "crashlytics" && <CrashesGuide values={values} projectId={projectId} />}
      {tab === "performance" && <PerformanceGuide values={values} projectId={projectId} />}
      {tab === "source" && <SourceGuide values={values} projectId={projectId} />}
      {tab === "releases" && <ReleasesGuide values={values} projectId={projectId} />}
      {tab === "player" && <PlayerGuide values={values} projectId={projectId} />}
      {tab === "userlogs" && <UserLogsGuide projectId={projectId} />}
    </>
  );
}
