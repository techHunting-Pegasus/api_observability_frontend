import { describe, expect, it, vi } from "vitest";
import { LogStore } from "./log-store";
import { MASK } from "./redact";

describe("LogStore", () => {
  it("adds entries with increasing ids and notifies subscribers", () => {
    const store = new LogStore(10, () => 1000);
    const listener = vi.fn();
    store.subscribe(listener);
    store.add({ level: "info", category: "player", message: "a" });
    store.add({ level: "warn", category: "media", message: "b" });
    expect(store.getEntries().map((entry) => [entry.id, entry.message, entry.time])).toEqual([
      [1, "a", 1000],
      [2, "b", 1000],
    ]);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("returns a new array on change (needed by useSyncExternalStore)", () => {
    const store = new LogStore();
    const before = store.getEntries();
    store.add({ level: "info", category: "env", message: "x" });
    expect(store.getEntries()).not.toBe(before);
  });

  it("drops the oldest entries past the cap and counts them", () => {
    const store = new LogStore(3);
    for (let index = 0; index < 5; index++) store.add({ level: "debug", category: "network", message: String(index) });
    expect(store.getEntries().map((entry) => entry.message)).toEqual(["2", "3", "4"]);
    expect(store.getDroppedCount()).toBe(2);
  });

  it("redacts message, data and network URL", () => {
    const store = new LogStore();
    store.add({
      level: "info",
      category: "drm",
      message: "→ https://lic.test/?token=abc",
      data: { headers: { Authorization: "Bearer z" } },
      network: { url: "https://cdn.test/s.ts?sig=1", requestType: "segment", method: "GET", status: 200, durationMs: 5, bytes: 10, ok: true },
    });
    const [entry] = store.getEntries();
    expect(entry.message).toContain(`token=${MASK}`);
    expect(entry.data).toEqual({ headers: { Authorization: MASK } });
    expect(entry.network?.url).toContain(`sig=${MASK}`);
  });

  it("clear empties the log and stops notifying after unsubscribe", () => {
    const store = new LogStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.add({ level: "info", category: "env", message: "x" });
    store.clear();
    expect(store.getEntries()).toEqual([]);
    unsubscribe();
    store.add({ level: "info", category: "env", message: "y" });
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
