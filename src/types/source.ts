/** Which kind of issue a snippet or AI suggestion belongs to. */
export type SourceIssueKind = "crash" | "performance";

/** A frame index in a report's stack, or the leaked class's definition. */
export type SnippetFrame = number | "definition";

export type SourceSnippetStatus = "ok" | "no_source" | "not_app_frame" | "file_not_found" | "no_line";

/** GET /api/v1/source/projects/:projectId/snippet */
export type SourceSnippet =
  | {
      status: "ok";
      path: string;
      line: number;
      startLine: number;
      endLine: number;
      lines: string[];
      buildUuid: string;
      /** The crash's own build had no source, so the latest uploaded build is shown (may differ). Missing on older backends. */
      fromOtherBuild?: boolean;
    }
  | { status: Exclude<SourceSnippetStatus, "ok">; message: string };

/** GET /api/v1/ai-fix/status */
export interface AiFixStatus {
  configured: boolean;
  providers: string[];
}

export interface FixSuggestionAnswer {
  cause: string;
  confidence: "low" | "medium" | "high";
  fixes: { title: string; explanation: string; code: string }[];
  notSure: boolean;
}

export interface SimilarIssueLink {
  title: string;
  url: string;
  source: "stackoverflow" | "github";
}

/** A cached AI answer for one issue. */
export interface FixSuggestion {
  id: string;
  provider: string;
  model: string;
  answer: FixSuggestionAnswer;
  links: SimilarIssueLink[];
  createdAt: string;
  updatedAt: string;
  /** When "Ask again" may call the AI again (10 minutes after the last answer). */
  refreshAvailableAt: string;
}
