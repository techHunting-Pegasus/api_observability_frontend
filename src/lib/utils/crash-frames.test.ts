import { describe, expect, it } from "vitest";
import type { CrashFrame } from "@/types";
import { crashKind, formatBytes, frameLocation, frameTitle, symbolicationNote } from "./crash-frames";

const frame = (overrides: Partial<CrashFrame> = {}): CrashFrame => ({
  address: "0x104a00300",
  imageName: "MyApp",
  imageUuid: "U",
  offset: "0x300",
  inApp: true,
  function: null,
  file: null,
  line: null,
  ...overrides,
});

describe("crash frame helpers", () => {
  it("shows the function when symbolicated, else image + offset, else the address", () => {
    expect(frameTitle(frame({ function: "Calc.compute()" }))).toBe("Calc.compute()");
    expect(frameTitle(frame())).toBe("MyApp + 0x300");
    expect(frameTitle(frame({ imageName: null, offset: null }))).toBe("0x104a00300");
  });

  it("shortens the file path and adds the line", () => {
    expect(frameLocation(frame({ file: "/Users/me/App/Calc.swift", line: 42 }))).toBe("Calc.swift:42");
    expect(frameLocation(frame({ file: "/Users/me/App/Calc.swift", line: null }))).toBe("Calc.swift");
    expect(frameLocation(frame())).toBeNull();
  });

  it("names the crash by exception, then signal", () => {
    expect(crashKind({ exceptionName: "NSRangeException", signal: "SIGABRT", crashType: "exception" })).toBe("NSRangeException");
    expect(crashKind({ exceptionName: null, signal: "SIGSEGV", crashType: "signal" })).toBe("SIGSEGV");
  });

  it("explains a missing dSYM with the UUID, and says nothing when symbolicated", () => {
    expect(symbolicationNote({ platform: "ios", symbolicationStatus: "pending_symbols", missingUuids: ["ABC"] })).toContain("ABC");
    expect(symbolicationNote({ platform: "ios", symbolicationStatus: "symbolicated", missingUuids: [] })).toBeNull();
  });

  it("asks for the mapping file on Android", () => {
    const note = symbolicationNote({ platform: "android", symbolicationStatus: "pending_symbols", missingUuids: ["1.4 (12)"] });
    expect(note).toContain("mapping file");
    expect(note).toContain("1.4 (12)");
    expect(note).not.toContain("dSYM");
  });

  it("never shows an empty line for an Android frame without a function", () => {
    expect(frameTitle(frame({ address: "", imageName: null, offset: null }))).toBe("Unknown function");
  });

  it("formats file sizes", () => {
    expect(formatBytes(500)).toBe("500 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(9 * 1024 * 1024)).toBe("9.0 MB");
  });
});
