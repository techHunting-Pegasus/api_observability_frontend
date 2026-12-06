import type { CrashFrame, SourceSnippet, SourceSnippetStatus } from "@/types";

/** One line of a snippet as the code view shows it. */
export interface SnippetRow {
  number: number;
  text: string;
  isProblem: boolean;
}

/** Numbered rows of an "ok" snippet, the problem line flagged. */
export function snippetRows(snippet: Extract<SourceSnippet, { status: "ok" }>): SnippetRow[] {
  return snippet.lines.map((text, index) => {
    const number = snippet.startLine + index;
    return { number, text, isProblem: number === snippet.line };
  });
}

/** The first frame in the app's own code with a file and line (the usual bug location), or null. */
export function firstAppFrameIndex(frames: CrashFrame[] | null): number | null {
  const index = (frames ?? []).findIndex(
    (frame) => frame.inApp && !!frame.file && !!frame.line && !frame.file.includes("<compiler-generated>") && !frame.file.includes(".sdk/"),
  );
  return index >= 0 ? index : null;
}

/** True when clicking this frame can show source (an app frame with a file). */
export function canShowSource(frame: CrashFrame): boolean {
  return frame.inApp && !!frame.file;
}

const STATUS_TITLES: Record<Exclude<SourceSnippetStatus, "ok">, string> = {
  no_source: "No source code for this build",
  not_app_frame: "Not your app's code",
  file_not_found: "File not in the uploaded source",
  no_line: "No line number yet",
};

/** Short title for a "cannot show code" answer; the backend message explains it. */
export function snippetStatusTitle(status: Exclude<SourceSnippetStatus, "ok">): string {
  return STATUS_TITLES[status];
}

/** Warning shown above code that comes from another build than the crash's, or null. */
export function otherBuildNote(snippet: Extract<SourceSnippet, { status: "ok" }>): string | null {
  if (!snippet.fromOtherBuild) return null;
  return `Source from another build (${snippet.buildUuid.slice(0, 8)}…), may differ from the code that crashed.`;
}

/** True when the fix is to set up source upload (link to the Docs). */
export function needsSourceSetup(status: SourceSnippetStatus): boolean {
  return status === "no_source";
}
