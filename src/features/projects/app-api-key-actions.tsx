"use client";
import { useState } from "react";
import { KeyRound, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { ConfirmDialog, Modal } from "@/components/ui/overlay";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/api/client";
import { getProjectApiKey, regenerateProjectApiKey } from "@/lib/api/projects";
import type { Platform } from "@/lib/platforms";
import { platformLabel } from "@/lib/utils/format";

interface Props {
  projectId: string;
  platform: Platform;
  /** Only the project owner may replace a key. */
  canRegenerate: boolean;
}

/** "View API key" and "Regenerate key" of one platform. The key is kept only while its dialog is open. */
export function AppApiKeyActions({ projectId, platform, canRegenerate }: Props) {
  const toast = useToast();
  const [shownKey, setShownKey] = useState<{ value: string; isNew: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const name = platformLabel(platform);

  async function viewKey() {
    setLoading(true);
    try {
      const { apiKey } = await getProjectApiKey(projectId, platform);
      setShownKey({ value: apiKey, isNew: false });
    } catch (error) {
      toast.error(`Could not load the ${name} API key: ${errorMessage(error)}`);
    } finally {
      setLoading(false);
    }
  }

  // Errors are shown by ConfirmDialog.
  async function regenerateKey() {
    const { apiKey } = await regenerateProjectApiKey(projectId, platform);
    setConfirming(false);
    setShownKey({ value: apiKey, isNew: true });
  }

  return (
    <>
      <Button variant="secondary" loading={loading} onClick={() => void viewKey()}>
        <KeyRound className="h-3.5 w-3.5" /> View API key
      </Button>
      {canRegenerate && (
        <Button variant="secondary" onClick={() => setConfirming(true)}>
          <RefreshCw className="h-3.5 w-3.5" /> Regenerate key
        </Button>
      )}

      <ConfirmDialog
        open={confirming}
        title={`Regenerate the ${name} API key?`}
        confirmLabel="Regenerate key"
        pendingLabel="Regenerating..."
        errorTitle="Unable to regenerate API key"
        onClose={() => setConfirming(false)}
        onConfirm={regenerateKey}
      >
        <p>
          This immediately invalidates the existing {name} key. Any {name} app still using it stops sending until updated. Other
          platforms are not affected.
        </p>
      </ConfirmDialog>

      <Modal
        open={shownKey !== null}
        onClose={() => setShownKey(null)}
        title={shownKey?.isNew ? `New ${name} API key` : `${name} API key`}
        dismissible={false}
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-soft">
            {shownKey?.isNew ? "Copy the new key and put it in your app." : `This key is used by your ${name} app.`} Close this dialog to
            hide it.
          </p>
          <code className="block break-all rounded-md border border-line bg-canvas px-3 py-2.5 font-mono text-xs">{shownKey?.value}</code>
          <div className="flex justify-end gap-2">
            <Button onClick={() => setShownKey(null)}>Done</Button>
            <CopyButton text={shownKey?.value ?? ""} label="Copy API key" size="md" />
          </div>
        </div>
      </Modal>
    </>
  );
}
