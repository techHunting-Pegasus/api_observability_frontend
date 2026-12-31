"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { PlatformBadge } from "@/components/ui/platform-badge";
import { useAsync } from "@/hooks/use-async";
import { getProjectApps } from "@/lib/api/projects";
import { PLATFORMS } from "@/lib/platforms";
import type { ProjectApp } from "@/types";
import { AddPlatformDialog } from "./add-platform-dialog";
import { AiSetupGuideSection } from "./ai-setup-guide-section";
import { AppApiKeyActions } from "./app-api-key-actions";
import { ConnectionStatus } from "./connection-status";
import { DownloadConfigButton } from "./download-config-button";
import { PLATFORM_SETUP } from "./platform-setup";

/** Settings section: the project's iOS and Android apps, each with its own key, config file and connection status. */
export function AppsSection({ projectId, isOwner }: { projectId: string; isOwner: boolean }) {
  const apps = useAsync((signal) => getProjectApps(projectId, signal), [projectId]);
  // A new project opens its settings with ?addPlatform=1, so the first app is added right away.
  const openAtStart = useSearchParams().get("addPlatform") === "1";
  const [adding, setAdding] = useState(openAtStart);

  if (apps.error && !apps.data) {
    return <ErrorState error={apps.error} title="Unable to load apps" description="The project's apps could not be loaded." onRetry={apps.reload} />;
  }
  if (!apps.data) return <Skeleton className="h-32 w-full" />;

  const items = apps.data;
  const refresh = async () => apps.setData(await getProjectApps(projectId));
  const closeDialog = () => {
    setAdding(false);
    // Drops ?addPlatform=1, so a page refresh does not open the dialog again.
    if (openAtStart) window.history.replaceState(null, "", window.location.pathname);
  };
  return (
    <>
      <section className="rounded-lg border border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold">Apps</h2>
            <p className="text-xs text-ink-faint">Each platform has its own API key, so iOS and Android data never mix.</p>
          </div>
          <Button variant="primary" disabled={items.length === PLATFORMS.length} onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" /> Add platform
          </Button>
        </div>
        {items.length === 0 ? (
          <p className="p-4 text-sm text-ink-soft">No app yet. Click Add platform to connect your iOS or Android app.</p>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((app) => (
              <AppRow key={app.id} projectId={projectId} app={app} isOwner={isOwner} onCheckConnection={refresh} />
            ))}
          </ul>
        )}
        {!isOwner && (
          <p className="border-t border-line bg-canvas/40 px-4 py-3 text-xs text-ink-faint">
            App managers can view and copy a key. Only the project owner can regenerate it.
          </p>
        )}
      </section>

      {items.map((app) => (
        <AiSetupGuideSection key={app.id} projectId={projectId} platform={app.platform} appIdentifier={app.appIdentifier} />
      ))}

      <AddPlatformDialog
        projectId={projectId}
        apps={items}
        open={adding}
        onClose={closeDialog}
        onAdded={(app) => apps.setData([...items, app])}
        onCheckConnection={refresh}
      />
    </>
  );
}

interface AppRowProps {
  projectId: string;
  app: ProjectApp;
  isOwner: boolean;
  onCheckConnection: () => Promise<void>;
}

function AppRow({ projectId, app, isOwner, onCheckConnection }: AppRowProps) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 p-4">
      <div className="space-y-1.5">
        <p className="flex flex-wrap items-center gap-2">
          <PlatformBadge platform={app.platform} />
          <span className="font-mono text-sm" title={PLATFORM_SETUP[app.platform].appIdLabel}>
            {app.appIdentifier}
          </span>
        </p>
        <p className="flex flex-wrap items-center gap-3">
          <ConnectionStatus app={app} onCheck={onCheckConnection} />
          <Link href={`/docs?project=${projectId}&platform=${app.platform}`} className="text-xs text-brand hover:underline">
            Setup guide
          </Link>
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <DownloadConfigButton projectId={projectId} platform={app.platform} />
        <AppApiKeyActions projectId={projectId} platform={app.platform} canRegenerate={isOwner} />
      </div>
    </li>
  );
}
