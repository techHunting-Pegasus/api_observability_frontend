"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Modal } from "@/components/ui/overlay";
import { errorMessage } from "@/lib/api/client";
import { addProjectApp } from "@/lib/api/projects";
import { PLATFORMS, type Platform } from "@/lib/platforms";
import { platformLabel } from "@/lib/utils/format";
import type { ProjectApp } from "@/types";
import { ConnectionStatus } from "./connection-status";
import { DownloadConfigButton } from "./download-config-button";
import { PLATFORM_SETUP } from "./platform-setup";

/** Same rule as the server: at least two parts separated by dots. */
const APP_ID_PATTERN = /^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)+$/;

interface Props {
  projectId: string;
  /** The project's current apps: a platform can be added only once. */
  apps: ProjectApp[];
  open: boolean;
  onClose: () => void;
  onAdded: (app: ProjectApp) => void;
  onCheckConnection: () => Promise<void>;
}

/** "Add platform", like Firebase: choose the platform, register the app, set it up, see its first data arrive. */
export function AddPlatformDialog({ projectId, apps, open, onClose, onAdded, onCheckConnection }: Props) {
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [registered, setRegistered] = useState(false);

  // Start from step 1 each time the dialog opens.
  useEffect(() => {
    if (open) {
      setPlatform(null);
      setRegistered(false);
    }
  }, [open]);

  const app = registered ? apps.find((item) => item.platform === platform) : undefined;
  return (
    <Modal open={open} onClose={onClose} title={platform ? `Add ${platformLabel(platform)} app` : "Add platform"} width="max-w-xl">
      {!platform && <ChoosePlatform usedPlatforms={apps.map((item) => item.platform)} onChoose={setPlatform} />}
      {platform && !app && (
        <RegisterApp
          projectId={projectId}
          platform={platform}
          onBack={() => setPlatform(null)}
          onRegistered={(newApp) => {
            onAdded(newApp);
            setRegistered(true);
          }}
        />
      )}
      {app && <SetUpAndCheck projectId={projectId} app={app} onCheckConnection={onCheckConnection} onClose={onClose} />}
    </Modal>
  );
}

function ChoosePlatform({ usedPlatforms, onChoose }: { usedPlatforms: Platform[]; onChoose: (platform: Platform) => void }) {
  return (
    <div className="space-y-3">
      <StepTitle number={1} title="Which app do you want to add?" />
      <div className="grid gap-3 sm:grid-cols-3">
        {PLATFORMS.map((platform) => {
          const isUsed = usedPlatforms.includes(platform);
          return <PlatformTile key={platform} label={platformLabel(platform)} note={isUsed ? "Already added" : "Add"} disabled={isUsed} onClick={() => onChoose(platform)} />;
        })}
        <PlatformTile label="Web" note="Coming later" disabled />
      </div>
    </div>
  );
}

function PlatformTile({ label, note, disabled, onClick }: { label: string; note: string; disabled: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg border border-line-strong bg-white px-4 py-5 text-center hover:border-brand hover:bg-brand-soft disabled:cursor-not-allowed disabled:border-line disabled:bg-canvas disabled:text-ink-faint"
    >
      <span className="block text-sm font-semibold">{label}</span>
      <span className="mt-1 block text-xs text-ink-soft">{note}</span>
    </button>
  );
}

interface RegisterAppProps {
  projectId: string;
  platform: Platform;
  onBack: () => void;
  onRegistered: (app: ProjectApp) => void;
}

function RegisterApp({ projectId, platform, onBack, onRegistered }: RegisterAppProps) {
  const setup = PLATFORM_SETUP[platform];
  const [appId, setAppId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const appIdentifier = appId.trim();
    if (!APP_ID_PATTERN.test(appIdentifier)) {
      setError(`Enter the full ${setup.appIdLabel.toLowerCase()}, e.g. ${setup.appIdExample}`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const { app } = await addProjectApp(projectId, { platform, appIdentifier });
      onRegistered(app);
    } catch (requestError) {
      setError(errorMessage(requestError));
      setSaving(false);
    }
  }

  return (
    <form noValidate onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      <StepTitle number={2} title="Register your app" />
      <Field label={setup.appIdLabel} htmlFor="app-id" error={error ?? undefined} hint={setup.appIdHint}>
        <Input
          id="app-id"
          autoFocus
          className="font-mono"
          placeholder={setup.appIdExample}
          value={appId}
          maxLength={255}
          aria-invalid={error !== null}
          onChange={(event) => setAppId(event.target.value)}
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button onClick={onBack} disabled={saving}>
          Back
        </Button>
        <Button type="submit" variant="primary" loading={saving}>
          Register app
        </Button>
      </div>
    </form>
  );
}

interface SetUpAndCheckProps {
  projectId: string;
  app: ProjectApp;
  onCheckConnection: () => Promise<void>;
  onClose: () => void;
}

function SetUpAndCheck({ projectId, app, onCheckConnection, onClose }: SetUpAndCheckProps) {
  const { configFile } = PLATFORM_SETUP[app.platform];
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <StepTitle number={3} title="Set up the SDK" />
        <p className="text-sm text-ink-soft">
          Download the config file (it holds this app&apos;s own API key). {configFile.whereToPut} Then follow the{" "}
          <Link href={`/docs?project=${projectId}&platform=${app.platform}`} target="_blank" className="text-brand hover:underline">
            setup guide
          </Link>
          , or give the AI agent guide in Settings to your coding agent.
        </p>
        <DownloadConfigButton projectId={projectId} platform={app.platform} />
      </div>
      <div className="space-y-3">
        <StepTitle number={4} title="Run your app" />
        <p className="text-sm text-ink-soft">This changes to Connected when the first data arrives. You can also close this and come back later.</p>
        <ConnectionStatus app={app} onCheck={onCheckConnection} />
      </div>
      <div className="flex justify-end">
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      </div>
    </div>
  );
}

function StepTitle({ number, title }: { number: number; title: string }) {
  return (
    <p className="text-sm font-medium">
      <span className="mr-2 text-xs text-ink-faint">Step {number} of 4</span>
      {title}
    </p>
  );
}
