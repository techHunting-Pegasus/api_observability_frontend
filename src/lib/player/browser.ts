import type { BrowserInfo } from "@/types/player";

function versionAfter(ua: string, token: RegExp): string {
  return ua.match(token)?.[1] ?? "";
}

function detectOs(ua: string): string {
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
  if (/Android/.test(ua)) return "Android";
  if (/Mac OS X|Macintosh/.test(ua)) return "macOS";
  if (/Windows/.test(ua)) return "Windows";
  if (/Linux|CrOS/.test(ua)) return "Linux";
  return "Unknown";
}

/**
 * Works out the browser from the user agent. Brave hides itself in the UA,
 * so the caller passes `isBrave` (from `navigator.brave`).
 * Order matters: Edge, Opera and Brave all contain "Chrome", and Chrome contains "Safari".
 */
export function detectBrowser(ua: string, isBrave = false): BrowserInfo {
  const os = detectOs(ua);
  const onIos = os === "iOS";

  let name = "Unknown";
  let version = "";
  if (/Edg(e|A|iOS)?\//.test(ua)) {
    name = "Edge";
    version = versionAfter(ua, /Edg(?:e|A|iOS)?\/([\d.]+)/);
  } else if (/OPR\/|OPT\//.test(ua)) {
    name = "Opera";
    version = versionAfter(ua, /OP[RT]\/([\d.]+)/);
  } else if (/Firefox\/|FxiOS\//.test(ua)) {
    name = "Firefox";
    version = versionAfter(ua, /(?:Firefox|FxiOS)\/([\d.]+)/);
  } else if (/CriOS\/|Chrome\//.test(ua)) {
    name = isBrave ? "Brave" : "Chrome";
    version = versionAfter(ua, /(?:CriOS|Chrome)\/([\d.]+)/);
  } else if (/Safari\//.test(ua) && /Version\//.test(ua)) {
    name = "Safari";
    version = versionAfter(ua, /Version\/([\d.]+)/);
  }

  // Apple requires every iOS browser to use WebKit, so Chrome on iPhone behaves like Safari.
  let engine: BrowserInfo["engine"] = "Unknown";
  if (onIos || name === "Safari") engine = "WebKit";
  else if (name === "Firefox") engine = "Gecko";
  else if (["Chrome", "Brave", "Edge", "Opera"].includes(name)) engine = "Blink";

  return { name, version, engine, os };
}
