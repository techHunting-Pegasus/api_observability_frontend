import { afterEach, describe, expect, it, vi } from "vitest";
import { replaceQueryInPlace, withQuery } from "./url";

describe("withQuery", () => {
  it("adds the query after a question mark", () => {
    expect(withQuery("/projects/p1", "q=abc")).toBe("/projects/p1?q=abc");
  });

  it("returns the bare path when the query is empty", () => {
    expect(withQuery("/projects/p1", "")).toBe("/projects/p1");
  });
});

describe("replaceQueryInPlace", () => {
  const replaceState = vi.fn();

  function fakeWindow(currentPath: string) {
    vi.stubGlobal("window", { location: { pathname: currentPath }, history: { state: { tree: 1 }, replaceState } });
  }

  afterEach(() => {
    replaceState.mockReset();
    vi.unstubAllGlobals();
  });

  it("replaces the URL in place with null state (Next.js keeps its own)", () => {
    fakeWindow("/projects/p1");
    replaceQueryInPlace("/projects/p1", "status=4xx");
    expect(replaceState).toHaveBeenCalledWith(null, "", "/projects/p1?status=4xx");
  });

  it("clears the query when it is empty", () => {
    fakeWindow("/projects/p1");
    replaceQueryInPlace("/projects/p1", "");
    expect(replaceState).toHaveBeenCalledWith(null, "", "/projects/p1");
  });

  it("does nothing once the user has navigated to another page", () => {
    fakeWindow("/projects/p1/releases");
    replaceQueryInPlace("/projects/p1", "q=abc");
    expect(replaceState).not.toHaveBeenCalled();
  });
});
