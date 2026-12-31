import { describe, expect, it } from "vitest";
import { buildAiIntegrationGuide } from "../ai-integration-guide";
import { API_KEY_PLACEHOLDER } from "../guide-snippets";
import { ANDROID_AI_GUIDE_FILE_NAME, ANDROID_AI_GUIDE_PROMPT, buildAndroidAiGuide } from "./android-ai-guide";
import { androidConfig, androidInterceptorCode, androidPlayerAnalyticsCode, androidStartCode, androidUserCode } from "./android-snippets";

const input = {
  apiKey: "obs_test_key_1234567890",
  baseUrl: "https://api.example.com",
  projectName: "Shop",
  appIdentifier: "com.example.shop",
  sourceUploadEnabled: true,
  generatedAt: new Date("2026-12-31T10:00:00Z"),
};
const guide = buildAndroidAiGuide(input);

/** "## Task 3: Start ..." → "## Task 3" */
function taskNumbers(text: string): string[] {
  return text.match(/^## (Task \d+|Final report|Troubleshooting|Rules)/gm) ?? [];
}

/** Every event name in the first column of a table. */
function eventNames(text: string): Set<string> {
  const rows = text.match(/^\| `[a-z_]+`.*?\|/gm) ?? [];
  return new Set(rows.flatMap((row) => row.match(/[a-z]+_[a-z_]+/g) ?? []));
}

describe("Android AI guide", () => {
  const iosGuide = buildAiIntegrationGuide({ ...input, bundleId: "com.example.shop" });

  it("has the same tasks in the same order as the iOS guide", () => {
    expect(taskNumbers(guide)).toEqual(taskNumbers(iosGuide));
    expect(taskNumbers(guide)).toHaveLength(15);
  });

  it("uses the same event names as the iOS guide, so both apps can be compared", () => {
    const androidOnly = [...eventNames(guide)].filter((name) => !eventNames(iosGuide).has(name));
    expect(androidOnly).toEqual(["player_cast_started", "player_cast_stopped"]);
    const iosOnly = [...eventNames(iosGuide)].filter((name) => !eventNames(guide).has(name));
    expect(iosOnly).toEqual(["player_airplay_started", "player_airplay_stopped"]);
  });

  it("fills in the project's values and the prompt", () => {
    expect(guide).toContain("| Project | Shop |");
    expect(guide).toContain("`com.example.shop`");
    expect(guide).toContain("https://api.example.com/api/v1/analytics/events");
    expect(guide).toContain(ANDROID_AI_GUIDE_PROMPT);
    expect(ANDROID_AI_GUIDE_PROMPT).toContain(ANDROID_AI_GUIDE_FILE_NAME);
    expect(guide).toContain("2026-12-31");
  });

  it("puts the key only in the config file and the curl check", () => {
    expect(guide).toContain(androidConfig(input).trim());
    expect(guide).toContain(`x-api-key: ${input.apiKey}`);
    expect(guide.split(input.apiKey)).toHaveLength(3);
  });

  it.each([API_KEY_PLACEHOLDER, "  "])("asks for the key when it is left out (%j)", (apiKey) => {
    const withoutKey = buildAndroidAiGuide({ ...input, apiKey });
    expect(withoutKey).toContain(`"apiKey": "${API_KEY_PLACEHOLDER}"`);
    expect(withoutKey).toContain("this file has no key. Ask the human");
    expect(withoutKey).toContain("x-api-key: <API key>");
  });

  it("reuses the Docs snippets so both stay the same", () => {
    for (const code of [androidStartCode, androidUserCode, androidInterceptorCode, androidPlayerAnalyticsCode]) {
      expect(guide).toContain(code);
    }
  });

  it("says whether source upload is on", () => {
    expect(guide).toContain("currently **on** for this project");
    expect(buildAndroidAiGuide({ ...input, sourceUploadEnabled: false })).toContain("currently **off** for this project");
  });

  it("keeps odd project names from breaking the Markdown", () => {
    const odd = buildAndroidAiGuide({ ...input, projectName: "My\n# App `x`" });
    expect(odd).toContain("| Project | My # App 'x' |");
  });

  it("closes every code block and has nothing left from iOS", () => {
    expect((guide.match(/^```/gm) ?? []).length % 2).toBe(0);
    expect(guide).not.toMatch(/undefined|\[object|localhost|Swift|Xcode|plist|dSYM|AVPlayer/);
  });
});
