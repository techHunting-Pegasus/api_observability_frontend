import { describe, expect, it } from "vitest";
import type { CrashFrame } from "@/types";
import { canShowSource, firstAppFrameIndex, needsSourceSetup, otherBuildNote, snippetRows, snippetStatusTitle } from "./source-snippet";

const frame = (overrides: Partial<CrashFrame>): CrashFrame => ({
  address: "0x1",
  imageName: "App",
  imageUuid: "U",
  offset: "0x1",
  inApp: true,
  function: "f",
  file: "/src/App/Home.swift",
  line: 3,
  ...overrides,
});

describe("snippetRows", () => {
  it("numbers lines from startLine and flags the problem line", () => {
    const rows = snippetRows({ status: "ok", path: "a.swift", line: 11, startLine: 10, endLine: 12, lines: ["a", "b", "c"], buildUuid: "U" });
    expect(rows).toEqual([
      { number: 10, text: "a", isProblem: false },
      { number: 11, text: "b", isProblem: true },
      { number: 12, text: "c", isProblem: false },
    ]);
  });
});

describe("firstAppFrameIndex", () => {
  it("skips system, compiler-generated and line-less frames", () => {
    const frames = [frame({ inApp: false }), frame({ file: "<compiler-generated>" }), frame({ line: null }), frame({})];
    expect(firstAppFrameIndex(frames)).toBe(3);
  });

  it("returns null when there is no app frame", () => {
    expect(firstAppFrameIndex([frame({ inApp: false })])).toBeNull();
    expect(firstAppFrameIndex(null)).toBeNull();
  });
});

describe("status helpers", () => {
  it("gives a title per status and a setup link only for no_source", () => {
    expect(snippetStatusTitle("no_source")).toBe("No source code for this build");
    expect(snippetStatusTitle("not_app_frame")).toBe("Not your app's code");
    expect(needsSourceSetup("no_source")).toBe(true);
    expect(needsSourceSetup("file_not_found")).toBe(false);
  });

  it("lets only app frames with a file be clicked", () => {
    expect(canShowSource(frame({}))).toBe(true);
    expect(canShowSource(frame({ inApp: false }))).toBe(false);
    expect(canShowSource(frame({ file: null }))).toBe(false);
  });
});

describe("otherBuildNote", () => {
  const ok = { status: "ok" as const, path: "App/Home.swift", line: 3, startLine: 1, endLine: 5, lines: [], buildUuid: "430710C1-FD81-32F0" };

  it("warns when the code comes from another build", () => {
    expect(otherBuildNote({ ...ok, fromOtherBuild: true })).toContain("430710C1");
  });

  it("says nothing for the crash's own build or an older backend", () => {
    expect(otherBuildNote({ ...ok, fromOtherBuild: false })).toBeNull();
    expect(otherBuildNote(ok)).toBeNull();
  });
});
