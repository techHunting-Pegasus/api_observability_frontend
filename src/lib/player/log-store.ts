import type { LogCategory, LogLevel, NetworkRecord, PlayerLogEntry } from "@/types/player";
import { redactData, redactText, redactUrl } from "./redact";

export const DEFAULT_LOG_CAP = 5000;

export interface NewLogEntry {
  level: LogLevel;
  category: LogCategory;
  message: string;
  data?: Record<string, unknown>;
  network?: NetworkRecord;
}

/**
 * In-memory log for one browser tab (Observer pattern).
 * The player engine and the capability probe publish entries; the console,
 * metrics and export subscribe. It also enforces two rules in one place:
 * every entry is redacted, and the list never grows past `cap`
 * (oldest entries are dropped and counted). Nothing is persisted or uploaded.
 */
export class LogStore {
  private entries: PlayerLogEntry[] = [];
  private listeners = new Set<() => void>();
  private nextId = 1;
  private droppedCount = 0;

  constructor(
    private readonly cap = DEFAULT_LOG_CAP,
    private readonly now: () => number = Date.now,
  ) {}

  add(entry: NewLogEntry): void {
    const safe: PlayerLogEntry = {
      id: this.nextId++,
      time: this.now(),
      level: entry.level,
      category: entry.category,
      message: redactText(entry.message),
      data: entry.data ? (redactData(entry.data) as Record<string, unknown>) : undefined,
      network: entry.network ? { ...entry.network, url: redactUrl(entry.network.url) } : undefined,
    };
    // A new array each time so React's useSyncExternalStore sees the change.
    const next = [...this.entries, safe];
    if (next.length > this.cap) {
      this.droppedCount += next.length - this.cap;
      next.splice(0, next.length - this.cap);
    }
    this.entries = next;
    this.emit();
  }

  clear(): void {
    this.entries = [];
    this.droppedCount = 0;
    this.emit();
  }

  getEntries = (): PlayerLogEntry[] => this.entries;

  getDroppedCount(): number {
    return this.droppedCount;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }
}
