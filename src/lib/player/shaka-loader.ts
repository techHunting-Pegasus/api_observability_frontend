import type shakaNamespace from "shaka-player";

export type ShakaLib = typeof shakaNamespace;

let loading: Promise<ShakaLib> | null = null;

/**
 * Loads Shaka Player on demand (about 300 KB gzipped), so only the Player Analyzer
 * page pays for it, and installs its browser polyfills once.
 * Browser-only: never call during server rendering.
 */
export function loadShaka(): Promise<ShakaLib> {
  if (!loading) {
    loading = import("shaka-player").then((module) => {
      const shaka = module.default;
      shaka.polyfill.installAll();
      return shaka;
    });
    // Allow a retry if the chunk failed to download (e.g. offline).
    loading.catch(() => {
      loading = null;
    });
  }
  return loading;
}
