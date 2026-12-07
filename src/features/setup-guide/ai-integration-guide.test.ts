import { describe, expect, it } from "vitest";
import {
  AI_GUIDE_FILE_NAME,
  AI_GUIDE_PROMPT,
  aiRunScriptCode,
  buildAiIntegrationGuide,
  observabilitySetupCode,
  testEventCurl,
  type AiGuideInput,
} from "./ai-integration-guide";
import { API_KEY_PLACEHOLDER, crashTestCode, customSessionCode, infoPlist } from "./guide-snippets";

const input: AiGuideInput = {
  apiKey: "obs_test_key_1234567890",
  baseUrl: "https://api.example.com",
  projectName: "Shop",
  bundleId: "com.example.shop",
  sourceUploadEnabled: true,
  generatedAt: new Date("2026-12-07T10:00:00Z"),
};

const TASK_HEADINGS = [
  "## Rules for the agent",
  "## Task 0:",
  "## Task 1:",
  "## Task 2:",
  "## Task 3:",
  "## Task 4:",
  "## Task 5:",
  "## Task 6:",
  "## Task 7:",
  "## Task 8:",
  "## Task 9:",
  "## Task 10:",
  "## Task 11:",
  "## Final report",
  "## Troubleshooting",
];

describe("AI integration guide", () => {
  it("has every section, in order", () => {
    const guide = buildAiIntegrationGuide(input);
    const positions = TASK_HEADINGS.map((heading) => guide.indexOf(heading));
    expect(positions.every((position) => position > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("fills in the project's values and the prompt", () => {
    const guide = buildAiIntegrationGuide(input);
    expect(guide).toContain("| Project | Shop |");
    expect(guide).toContain("`com.example.shop`");
    expect(guide).toContain("https://api.example.com/api/v1/analytics/events");
    expect(guide).toContain(AI_GUIDE_PROMPT);
    expect(AI_GUIDE_PROMPT).toContain(AI_GUIDE_FILE_NAME);
    expect(guide).toContain("2026-12-07");
  });

  it("puts the key only in the plist and the curl check, never in Swift", () => {
    const guide = buildAiIntegrationGuide(input);
    expect(guide).toContain(infoPlist(input));
    expect(guide).toContain(`x-api-key: ${input.apiKey}`);
    expect(observabilitySetupCode).not.toContain(input.apiKey);
    expect(guide.split(input.apiKey).length - 1).toBe(2);
  });

  it("uses a placeholder and asks for the key when the key is left out", () => {
    const guide = buildAiIntegrationGuide({ ...input, apiKey: API_KEY_PLACEHOLDER });
    expect(guide).toContain(`<string>${API_KEY_PLACEHOLDER}</string>`);
    expect(guide).toContain("this file has no key. Ask the human");
    expect(guide).toContain("x-api-key: <API key>");
    expect(guide).not.toContain(input.apiKey);
  });

  it("treats an empty key like a missing key", () => {
    const guide = buildAiIntegrationGuide({ ...input, apiKey: "  " });
    expect(guide).toContain(`<string>${API_KEY_PLACEHOLDER}</string>`);
  });

  it("reuses the Docs snippets so both stay the same", () => {
    const guide = buildAiIntegrationGuide(input);
    expect(guide).toContain(customSessionCode);
    expect(guide).toContain(crashTestCode);
    expect(guide).toContain(aiRunScriptCode);
  });

  it("says whether source upload is on", () => {
    expect(buildAiIntegrationGuide(input)).toContain("currently **on** for this project");
    const off = buildAiIntegrationGuide({ ...input, sourceUploadEnabled: false });
    expect(off).toContain("currently **off** for this project");
    expect(off).toContain("turn on *Upload source code at archive*");
  });

  it("escapes the source post-action for the .xcscheme XML", () => {
    const guide = buildAiIntegrationGuide(input);
    expect(guide).toContain("scriptText = \"mkdir -p &quot;$HOME/Library/Logs/APIObservability&quot;&#10;");
    expect(guide).toContain("2&gt;&amp;1&#10;exit 0");
  });

  it("keeps odd project names from breaking the Markdown", () => {
    const guide = buildAiIntegrationGuide({ ...input, projectName: "My\n# App `x`", bundleId: "com.x`y" });
    expect(guide).toContain("| Project | My # App 'x' |");
    expect(guide).toContain("`com.x'y`");
  });

  it("never points the agent at localhost", () => {
    expect(buildAiIntegrationGuide(input)).not.toMatch(/localhost|127\.0\.0\.1/);
  });

  it("is the same text for the same input", () => {
    expect(buildAiIntegrationGuide(input)).toBe(buildAiIntegrationGuide(input));
  });

  it("sends a test event in the shape the backend accepts", () => {
    const curl = testEventCurl("https://api.example.com/api/v1/analytics/events", "k");
    for (const field of ["eventId", "sessionId", "anonymousId", "name", "type", "timestamp", "sentAt"]) {
      expect(curl).toContain(`"${field}":`);
    }
    expect(curl).toContain('"type":"custom"');
  });

  it("starts the SDK on the main actor, as APIAnalytics.start requires", () => {
    expect(observabilitySetupCode).toContain("@MainActor\n    static func start()");
  });

  it("never fails the build from the Run Script", () => {
    expect(aiRunScriptCode).not.toContain("exit 1");
    expect(aiRunScriptCode).toContain("warning: APIObservability");
  });
});
