import { describe, expect, it } from "vitest";
import { MASK, redactData, redactHeaders, redactText, redactUrl } from "./redact";

describe("redactUrl", () => {
  it("masks token-like query params and keeps the rest", () => {
    const out = redactUrl("https://cdn.test/a.m3u8?token=abc123&quality=hd&Signature=xyz");
    expect(out).toBe(`https://cdn.test/a.m3u8?token=${MASK}&quality=hd&Signature=${MASK}`);
  });

  it("removes user:password from the URL", () => {
    expect(redactUrl("https://bob:secret@cdn.test/a.mpd")).toBe("https://cdn.test/a.mpd");
  });

  it("returns clean and invalid URLs unchanged", () => {
    expect(redactUrl("https://cdn.test/a.mpd?q=1")).toBe("https://cdn.test/a.mpd?q=1");
    expect(redactUrl("not a url")).toBe("not a url");
  });
});

describe("redactText", () => {
  it("masks URLs inside a sentence", () => {
    expect(redactText("failed: https://lic.test/x?auth=SECRET done")).toBe(`failed: https://lic.test/x?auth=${MASK} done`);
  });
});

describe("redactHeaders / redactData", () => {
  it("masks auth headers only", () => {
    expect(redactHeaders({ Authorization: "Bearer x", "x-dt-auth-token": "t", "Content-Type": "a/b" })).toEqual({
      Authorization: MASK,
      "x-dt-auth-token": MASK,
      "Content-Type": "a/b",
    });
  });

  it("deep-masks sensitive keys and URLs in nested data", () => {
    const out = redactData({ headers: { Cookie: "c" }, list: ["https://a.test/?key=1"], count: 2 });
    expect(out).toEqual({ headers: { Cookie: MASK }, list: [`https://a.test/?key=${MASK}`], count: 2 });
  });

  it("cuts very long strings", () => {
    const out = redactData({ body: "x".repeat(600) }) as { body: string };
    expect(out.body).toBe(`${"x".repeat(500)}… (600 chars)`);
  });
});
