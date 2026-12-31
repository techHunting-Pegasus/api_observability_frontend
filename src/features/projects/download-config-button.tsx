"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/api/client";
import { getProjectApiKey } from "@/lib/api/projects";
import { SDK_BASE_URL } from "@/lib/config";
import type { Platform } from "@/lib/platforms";
import { saveTextFile } from "@/lib/utils/save-text-file";
import { PLATFORM_SETUP } from "./platform-setup";

/**
 * Downloads the SDK's config file (API key + server URL) for one platform, so
 * nobody types these values by hand. The key is fetched on click (not kept in
 * the page) like "View API key".
 */
export function DownloadConfigButton({ projectId, platform }: { projectId: string; platform: Platform }) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const { configFile } = PLATFORM_SETUP[platform];

  async function handleDownload() {
    setLoading(true);
    try {
      const { apiKey } = await getProjectApiKey(projectId, platform);
      saveTextFile(configFile.name, configFile.build({ apiKey, baseUrl: SDK_BASE_URL }), configFile.mimeType);
      toast.success(`${configFile.name} downloaded. ${configFile.whereToPut}`);
    } catch (error) {
      toast.error(`Could not download ${configFile.name}: ${errorMessage(error)}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="secondary" loading={loading} onClick={() => void handleDownload()}>
      <Download className="h-3.5 w-3.5" /> Download {configFile.name}
    </Button>
  );
}
