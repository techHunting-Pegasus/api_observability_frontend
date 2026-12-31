"use client";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { useAsync } from "@/hooks/use-async";
import { toApiError } from "@/lib/api/client";
import { getAppUser, setUserDebug } from "@/lib/api/user-logs";
import type { UserRef } from "@/lib/platforms";

/**
 * Live debug switch of one user. The app learns the new value with its next log
 * upload, so it takes a few seconds while the app is open.
 */
export function DebugToggle({ projectId, userRef }: { projectId: string; userRef: UserRef }) {
  const toast = useToast();
  const user = useAsync((signal) => getAppUser(projectId, userRef, signal), [projectId, userRef]);
  const [saving, setSaving] = useState(false);

  // The user header above already shows why loading failed.
  if (!user.data) return null;
  const enabled = user.data.debugEnabled;

  async function change(next: "on" | "off") {
    setSaving(true);
    try {
      const { debugEnabled } = await setUserDebug(projectId, userRef, next === "on");
      user.setData((current) => (current ? { ...current, debugEnabled } : current));
      toast.success(debugEnabled ? "Live debug is on for this user." : "Live debug is off for this user.");
    } catch (error) {
      toast.error(`Could not change live debug: ${toApiError(error).message}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card
      className="mb-4"
      title="Live debug for this user"
      actions={
        <Segmented
          label="Live debug"
          value={enabled ? "on" : "off"}
          onChange={(next) => void change(next)}
          options={[
            { value: "off", label: "Off", disabled: saving },
            { value: "on", label: "On", disabled: saving },
          ]}
        />
      }
    >
      <p className="text-sm text-ink-soft">
        {enabled
          ? "On: events show up live below and are also counted in Analytics. The app learns this with its next log line, so the first event can take a few seconds."
          : "Off: events are sent in batches and only counted in Analytics. Turn it on to watch this user's events live."}
      </p>
    </Card>
  );
}
