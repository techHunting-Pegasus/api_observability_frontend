/**
 * Copy-paste code for the Android setup guide. Plain functions (no React), like
 * guide-snippets.ts for iOS, so the exact text is unit tested. The code must
 * match the public API of the Android SDK (repo api-observability-android).
 */

export const ANDROID_CONFIG_FILE_NAME = "api-observability.json";

/** The file the SDK reads from app/src/main/assets/ when the app starts. */
export function androidConfig(values: { apiKey: string; baseUrl: string }): string {
  return JSON.stringify({ apiKey: values.apiKey, baseUrl: values.baseUrl }, null, 2) + "\n";
}
