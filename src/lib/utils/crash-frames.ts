import type { CrashFrame, CrashReport } from "@/types";

/** Main text of a stack line: the function name, or image + offset when not symbolicated. */
export function frameTitle(frame: CrashFrame): string {
  if (frame.function) return frame.function;
  if (frame.imageName && frame.offset) return `${frame.imageName} + ${frame.offset}`;
  return frame.address || "Unknown function";
}

/** "Calc.swift:42" from a full path, or null when the frame has no file. */
export function frameLocation(frame: CrashFrame): string | null {
  if (!frame.file) return null;
  const fileName = frame.file.split("/").pop() ?? frame.file;
  return frame.line ? `${fileName}:${frame.line}` : fileName;
}

/** What crashed, in one line: "NSRangeException" or "SIGSEGV". */
export function crashKind(report: Pick<CrashReport, "exceptionName" | "signal" | "crashType">): string {
  return report.exceptionName ?? report.signal ?? report.crashType;
}

/**
 * Explains why a stack is not readable yet, or null when it is.
 * Shown above the stack so a missing dSYM is never mistaken for a bug.
 */
export function symbolicationNote(report: Pick<CrashReport, "platform" | "symbolicationStatus" | "missingUuids">): string | null {
  switch (report.symbolicationStatus) {
    case "received":
      return "This report is still being processed. Refresh in a minute.";
    case "pending_symbols":
      if (report.platform === "android") {
        return `No mapping file uploaded for this build yet (${report.missingUuids.join(", ")}). Build it once more with the Gradle script (Docs → Crashlytics) and this stack becomes readable automatically.`;
      }
      return `No dSYM uploaded for this build yet (${report.missingUuids.join(", ")}). Upload it with scripts/upload-dsyms.sh and this stack is symbolicated automatically.`;
    case "failed":
      return "Symbolication failed on the server (see backend logs). The stack is shown as the phone sent it.";
    default:
      return null;
  }
}

/** "8.8 MB" style size for the dSYM list. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
