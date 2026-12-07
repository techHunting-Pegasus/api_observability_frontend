"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/api/client";
import { getProjectApiKey } from "@/lib/api/projects";
import { SDK_BASE_URL } from "@/lib/config";
import { INFO_PLIST_FILE_NAME, infoPlist } from "@/features/setup-guide/guide-snippets";

/** Saves text as a file in the browser's Downloads folder. Shared with the AI setup guide download. */
export function saveTextFile(fileName: string, text: string, mimeType = "application/xml") {
  const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Downloads APIObservability-Info.plist filled with this project's API key and
 * the backend URL, so it can be dragged straight into Xcode instead of typed.
 * The key is fetched on click (not kept in the page) like "View API key".
 */
export function DownloadPlistButton({ projectId }: { projectId: string }) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  async function handleDownload() {
    setLoading(true);
    try {
      const { apiKey } = await getProjectApiKey(projectId);
      saveTextFile(INFO_PLIST_FILE_NAME, infoPlist({ apiKey, baseUrl: SDK_BASE_URL }));
      toast.success(`${INFO_PLIST_FILE_NAME} downloaded. Drag it into your Xcode project.`);
    } catch (error) {
      toast.error(`Could not download the plist: ${errorMessage(error)}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="secondary" loading={loading} onClick={() => void handleDownload()}>
      <Download className="h-3.5 w-3.5" /> Download {INFO_PLIST_FILE_NAME}
    </Button>
  );
}
