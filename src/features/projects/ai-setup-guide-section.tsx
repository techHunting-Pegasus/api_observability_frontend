"use client";
import { useState } from "react";
import { Bot, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/api/client";
import { getProject, getProjectApiKey } from "@/lib/api/projects";
import { SDK_BASE_URL } from "@/lib/config";
import { saveTextFile } from "@/features/projects/download-plist-button";
import { AI_GUIDE_FILE_NAME, AI_GUIDE_PROMPT, buildAiIntegrationGuide } from "@/features/setup-guide/ai-integration-guide";
import { API_KEY_PLACEHOLDER } from "@/features/setup-guide/guide-snippets";

/**
 * Settings section: downloads APIObservability-AI-Setup.md, a step-by-step file an
 * AI coding agent (Claude Code, Codex, Cursor...) follows to add the SDK end to end.
 * The project and key are fetched on click (not kept in the page), like the plist download.
 */
export function AiSetupGuideSection({ projectId }: { projectId: string }) {
  const toast = useToast();
  const [includeApiKey, setIncludeApiKey] = useState(true);
  const [loading, setLoading] = useState(false);

  async function handleDownload() {
    setLoading(true);
    try {
      // Fresh project data, so the file shows the current "Upload source code" switch.
      const project = await getProject(projectId);
      const apiKey = includeApiKey ? (await getProjectApiKey(projectId)).apiKey : API_KEY_PLACEHOLDER;
      const guide = buildAiIntegrationGuide({
        apiKey,
        baseUrl: SDK_BASE_URL,
        projectName: project.name,
        bundleId: project.bundleId,
        sourceUploadEnabled: project.sourceUploadEnabled === true,
        generatedAt: new Date(),
      });
      saveTextFile(AI_GUIDE_FILE_NAME, guide, "text/markdown");
      toast.success(`${AI_GUIDE_FILE_NAME} downloaded. Put it in your app's folder and give your agent the prompt.`);
    } catch (error) {
      const hint = includeApiKey ? " You can untick “Include API key” to download it without the key." : "";
      toast.error(`Could not create the AI setup guide: ${errorMessage(error)}.${hint}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-6 rounded-lg border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand">
            <Bot className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold">AI agent setup guide</h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-soft">
              One Markdown file that Claude Code, Codex, Cursor or any coding agent follows to add the SDK to your app end
              to end: package, plist, start code, API logs, analytics, crashes with dSYM upload, performance, source upload
              and Release Monitor, then a checklist that proves it works.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-ink-soft">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-line-strong"
              checked={includeApiKey}
              onChange={(event) => setIncludeApiKey(event.target.checked)}
            />
            Include API key
          </label>
          <Button variant="secondary" loading={loading} onClick={() => void handleDownload()}>
            <Download className="h-3.5 w-3.5" /> Download {AI_GUIDE_FILE_NAME}
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas/40 px-4 py-3">
        <p className="min-w-0 flex-1 text-xs text-ink-soft">
          Then tell your agent: <span className="font-mono text-ink">{AI_GUIDE_PROMPT}</span>
        </p>
        <CopyButton text={AI_GUIDE_PROMPT} label="Copy prompt" />
      </div>
      {includeApiKey && (
        <p className="border-t border-line px-4 py-2 text-xs text-ink-faint">
          The file contains the API key. The agent keeps it only in APIObservability-Info.plist and adds that file to
          .gitignore; don&apos;t commit the guide itself.
        </p>
      )}
    </section>
  );
}
