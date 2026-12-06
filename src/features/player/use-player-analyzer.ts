"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import type { Capabilities, PlayerLogEntry, PlayerMetrics, StreamInput } from "@/types/player";
import { probeCapabilities } from "@/lib/player/capabilities";
import { LogStore } from "@/lib/player/log-store";
import { EMPTY_METRICS } from "@/lib/player/metrics";
import { ShakaEngine, type PlayerEngine } from "@/lib/player/shaka-engine";
import { loadShaka, type ShakaLib } from "@/lib/player/shaka-loader";

const EMPTY_ENTRIES: PlayerLogEntry[] = [];

/** Subscribes a component to the log store (re-renders on every new entry). */
export function useLogEntries(store: LogStore): PlayerLogEntry[] {
  return useSyncExternalStore(store.subscribe, store.getEntries, () => EMPTY_ENTRIES);
}

function logCapabilities(store: LogStore, caps: Capabilities, shakaSupported: boolean): void {
  const b = caps.browser;
  store.add({ level: "info", category: "env", message: `Browser: ${b.name} ${b.version} · engine ${b.engine} · ${b.os}` });
  store.add({
    level: "info",
    category: "env",
    message: `MSE ${caps.mse ? "yes" : "no"} · ManagedMSE ${caps.managedMse ? "yes" : "no"} · native HLS ${caps.nativeHls ? "yes" : "no"} · EME ${caps.eme ? "yes" : "no"} · secure page ${caps.secureContext ? "yes" : "no"}`,
  });
  store.add({ level: "info", category: "env", message: `DRM: Widevine ${caps.drm.widevine} · PlayReady ${caps.drm.playready} · FairPlay ${caps.drm.fairplay} · ClearKey ${caps.drm.clearkey}` });
  const missing = caps.codecs.filter((codec) => !codec.supported).map((codec) => codec.label);
  store.add({ level: "info", category: "env", message: missing.length ? `Codecs NOT supported here: ${missing.join(", ")}` : "All checked codecs supported" });
  if (!shakaSupported) store.add({ level: "error", category: "env", message: "Shaka Player reports this browser as unsupported (no MSE and no native HLS)." });
}

/**
 * Owns everything the Player Analyzer page needs: the log store, the browser
 * capability probe, the player engine and live metrics. All state is in memory
 * for this tab only; closing the tab drops it.
 */
export function usePlayerAnalyzer(videoRef: RefObject<HTMLVideoElement | null>) {
  const storeRef = useRef<LogStore | null>(null);
  if (!storeRef.current) storeRef.current = new LogStore();
  const store = storeRef.current;

  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<PlayerMetrics>(EMPTY_METRICS);
  const [activeInput, setActiveInput] = useState<StreamInput | null>(null);
  const engineRef = useRef<PlayerEngine | null>(null);
  const libRef = useRef<ShakaLib | null>(null);

  // Load Shaka and probe the browser once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const shaka = await loadShaka();
        const support = await shaka.Player.probeSupport();
        if (cancelled) return;
        const caps = probeCapabilities(support.drm);
        libRef.current = shaka;
        setCapabilities(caps);
        logCapabilities(store, caps, shaka.Player.isBrowserSupported());
      } catch (error) {
        if (cancelled) return;
        const message = `Couldn't load the player library: ${String(error)}. Check your connection and reload.`;
        setSetupError(message);
        store.add({ level: "error", category: "env", message });
      }
    })();
    return () => {
      cancelled = true;
      void engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [store]);

  // Refresh metrics once a second while a stream is loaded.
  useEffect(() => {
    if (!activeInput) return;
    const timer = setInterval(() => {
      if (engineRef.current) setMetrics(engineRef.current.getMetrics());
    }, 1000);
    return () => clearInterval(timer);
  }, [activeInput]);

  const play = useCallback(
    async (input: StreamInput) => {
      const video = videoRef.current;
      if (!video || !libRef.current || !capabilities) return;
      if (!engineRef.current) engineRef.current = new ShakaEngine(libRef.current, video, store, capabilities);
      setActiveInput(input);
      setMetrics(EMPTY_METRICS);
      await engineRef.current.load(input);
    },
    [capabilities, store, videoRef],
  );

  const stop = useCallback(async () => {
    await engineRef.current?.destroy();
    setActiveInput(null);
    store.add({ level: "info", category: "player", message: "Stopped" });
  }, [store]);

  return { store, capabilities, setupError, metrics, activeInput, play, stop, ready: capabilities !== null };
}
