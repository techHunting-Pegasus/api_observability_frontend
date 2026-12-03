export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://api-observability-backend.onrender.com"
).replace(/\/+$/, "");

/**
 * Backend URL the iOS app must send to. Shown in the Docs code samples and
 * written into the downloadable APIObservability-Info.plist. Separate from
 * API_BASE_URL so a dashboard running against a local backend still hands
 * out the production URL. Override with NEXT_PUBLIC_SDK_BASE_URL.
 */
export const SDK_BASE_URL = (
  process.env.NEXT_PUBLIC_SDK_BASE_URL ?? "https://api-observability-backend.onrender.com"
).replace(/\/+$/, "");
