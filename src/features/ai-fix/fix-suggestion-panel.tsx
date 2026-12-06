"use client";
import { useState } from "react";
import { ExternalLink, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CodeBlock } from "@/features/setup-guide/guide-blocks";
import { useAsync } from "@/hooks/use-async";
import { getAiFixStatus, getFixSuggestion, requestFixSuggestion } from "@/lib/api/ai-fix";
import { getProject } from "@/lib/api/projects";
import { toApiError } from "@/lib/api/client";
import { confidenceLabel, minutesUntilRefresh } from "@/lib/utils/ai-fix-format";
import { cn } from "@/lib/utils/cn";
import type { FixSuggestion, SourceIssueKind } from "@/types";

interface PanelProps {
  projectId: string;
  kind: SourceIssueKind;
  issueId: string;
}

/**
 * "Explain and suggest a fix". Hidden when the server has no AI provider or
 * the project turned AI suggestions off. Shows the cached answer when there is one.
 */
export function FixSuggestionPanel({ projectId, kind, issueId }: PanelProps) {
  const availability = useAsync(async (signal) => {
    const [status, project] = await Promise.all([getAiFixStatus(signal), getProject(projectId, signal)]);
    return status.configured && project.aiFixEnabled !== false;
  }, [projectId]);
  if (!availability.data) return null;
  return <SuggestionCard projectId={projectId} kind={kind} issueId={issueId} />;
}

function SuggestionCard({ projectId, kind, issueId }: PanelProps) {
  const cached = useAsync((signal) => getFixSuggestion(projectId, kind, issueId, signal).catch(() => null), [projectId, kind, issueId]);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const suggestion = cached.data;

  const ask = async (refresh: boolean) => {
    setAsking(true);
    setError(null);
    try {
      cached.setData(await requestFixSuggestion(projectId, kind, issueId, refresh));
    } catch (failure) {
      setError(toApiError(failure).message);
    } finally {
      setAsking(false);
    }
  };

  return (
    <Card
      title="AI fix suggestion"
      subtitle={suggestion ? `AI suggestion, check before applying · ${suggestion.provider} · ${suggestion.model}` : undefined}
      actions={suggestion && <AskAgainButton suggestion={suggestion} asking={asking} onAsk={() => void ask(true)} />}
    >
      {error && <p role="alert" className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      {suggestion ? (
        <SuggestionBody suggestion={suggestion} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-soft">Get a likely cause and two or more possible fixes, based on the stack and about 20 lines of your code (secrets removed).</p>
          <Button variant="primary" loading={asking} disabled={cached.loading} onClick={() => void ask(false)}>
            <Sparkles className="h-4 w-4" /> {asking ? "Thinking..." : "Explain and suggest a fix"}
          </Button>
        </div>
      )}
    </Card>
  );
}

function AskAgainButton({ suggestion, asking, onAsk }: { suggestion: FixSuggestion; asking: boolean; onAsk: () => void }) {
  const minutes = minutesUntilRefresh(suggestion.refreshAvailableAt);
  return (
    <Button size="sm" loading={asking} disabled={minutes > 0} onClick={onAsk} title={minutes > 0 ? `Available in ${minutes} min` : undefined}>
      <RotateCcw className="h-3.5 w-3.5" /> {minutes > 0 ? `Ask again in ${minutes} min` : "Ask again"}
    </Button>
  );
}

function SuggestionBody({ suggestion }: { suggestion: FixSuggestion }) {
  const { answer } = suggestion;
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-start gap-2">
        <ConfidenceBadge confidence={answer.confidence} />
        <p className="min-w-0 flex-1 leading-6">{answer.cause}</p>
      </div>
      {answer.notSure && (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          The AI is not sure: the code it saw may not be enough. Treat these as ideas to check.
        </p>
      )}
      <ol className="space-y-3">
        {answer.fixes.map((fix, index) => (
          <li key={index} className="space-y-2">
            <p className="font-medium">
              {index + 1}. {fix.title}
            </p>
            <p className="text-ink-soft">{fix.explanation}</p>
            {fix.code && <CodeBlock code={fix.code} label="Swift" />}
          </li>
        ))}
      </ol>
      <SimilarLinks links={suggestion.links} />
    </div>
  );
}

function ConfidenceBadge({ confidence }: { confidence: FixSuggestion["answer"]["confidence"] }) {
  const tone = {
    high: "bg-emerald-50 text-emerald-700",
    medium: "bg-amber-50 text-amber-800",
    low: "bg-red-50 text-red-700",
  }[confidence];
  return <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium", tone)}>{confidenceLabel(confidence)}</span>;
}

function SimilarLinks({ links }: { links: FixSuggestion["links"] }) {
  if (links.length === 0) return null;
  return (
    <div>
      <p className="mb-1 text-xs font-semibold text-ink-soft">Similar issues</p>
      <ul className="space-y-1">
        {links.map((link) => (
          <li key={link.url}>
            <a href={link.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-brand hover:underline">
              <ExternalLink className="h-3 w-3" /> {link.title}
              <span className="text-ink-faint">({link.source === "github" ? "GitHub" : "Stack Overflow"})</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
