import { describe, expect, it } from "vitest";
import {
  playerObserverCode,
  analyticsFullConfigCode,
  analyticsUrl,
  appDelegateStartCode,
  appStartCode,
  INFO_PLIST_FILE_NAME,
  infoPlist,
  logsFullConfigCode,
  manualUploadCode,
  monitoringUrl,
  performanceConfigCode,
  sourcePostActionCode,
  sourceUploadCode,
  releaseReportCode,
  type GuideValues,
} from "./guide-snippets";

const values: GuideValues = {
  apiKey: "obs_test_key",
  baseUrl: "https://api.example.com",
  projectName: "Shop",
  bundleId: "com.example.shop",
};

describe("setup guide snippets", () => {
  it("builds the endpoints the SDK expects", () => {
    expect(monitoringUrl(values)).toBe("https://api.example.com/api/v1/monitoring/logs");
    expect(analyticsUrl(values)).toBe("https://api.example.com/api/v1/analytics/events");
  });

  it("fills the project's key and URLs into the start code", () => {
    const code = appStartCode(values);
    expect(code).toContain('apikey: "obs_test_key"'); // logs config uses lowercase apikey
    expect(code).toContain('apiKey: "obs_test_key"'); // analytics config uses apiKey
    expect(code).toContain("https://api.example.com/api/v1/monitoring/logs");
    expect(code).toContain("import APIObservabilityKit");
  });

  it("starts the SDK only when the app's switch is on, in SwiftUI and UIKit", () => {
    for (const code of [appStartCode(values), appDelegateStartCode(values)]) {
      expect(code).toContain("static let isSDKEnabled = true");
      expect(code).toContain("if Self.isSDKEnabled { startObservability() }");
      expect(code).toContain("func startObservability() {");
    }
  });

  it("keeps the SDK's argument order in the full logs config", () => {
    const code = logsFullConfigCode(values);
    const order = ["enabled:", "uploadLogs:", "monitoringURL:", "apikey:", "ignoredHosts:", "sensitiveHeaders:", "deviceId:", "includedHosts:", "uploadResponseBody:", "logToConsole:"];
    const positions = order.map((label) => code.indexOf(label));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("keeps the analytics init argument order", () => {
    const code = analyticsFullConfigCode(values);
    const order = ["apiKey:", "endpoint:", "debug:", "debugDeviceName:", "flushInterval:", "batchSize:", "autoTrackScreens:", "sessionTimeout:", "autoTrackCrashes:", "logUploads:", "autoTrackPerformance:", "performanceProfiling:", "autoTrackPlayers:", "captureLogs:"];
    const positions = order.map((label) => code.indexOf(label));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("shows the performance flags with the project's key, profiling only in DEBUG", () => {
    const code = performanceConfigCode(values);
    expect(code).toContain('apiKey: "obs_test_key"');
    expect(code.indexOf("autoTrackPerformance:")).toBeLessThan(code.indexOf("performanceProfiling:"));
    expect(code.indexOf("#if DEBUG")).toBeLessThan(code.indexOf("configuration.performanceProfiling = true"));
  });

  it("writes the plist and the manual upload command with the project's values", () => {
    expect(infoPlist(values)).toContain("<string>obs_test_key</string>");
    expect(infoPlist(values)).toContain("<string>https://api.example.com</string>");
    expect(manualUploadCode(values)).toContain("--url https://api.example.com");
  });

  it("fills the project's URL and key into the manual source upload", () => {
    const code = sourceUploadCode(values);
    expect(code).toContain("upload-source.sh");
    expect(code).toContain("--url https://api.example.com");
    expect(code).toContain("--api-key obs_test_key");
    expect(sourcePostActionCode).toContain("upload-source.sh");
  });

  it("fills the project's URL and key into the manual release report", () => {
    const code = releaseReportCode(values);
    expect(code).toContain("report-release.sh");
    expect(code).toContain("--url https://api.example.com");
    expect(code).toContain("--api-key obs_test_key");
  });

  it("shows the Player Observer lines with the SDK's API names", () => {
    const code = playerObserverCode(values);
    expect(code).toContain(`APIAnalyticsConfiguration(apiKey: "${values.apiKey}")`);
    expect(code).toContain('APIAnalytics.shared.setUserId("user_8841")');
    expect(code).toContain('APIAnalytics.shared.setPlayerContent(player, id: "movie_123", title: "Big Buck Bunny")');
  });

  it("escapes XML characters so the downloaded plist stays valid", () => {
    const plist = infoPlist({ apiKey: "a<b&c", baseUrl: "https://x.com" });
    expect(plist).toContain("<string>a&lt;b&amp;c</string>");
    expect(INFO_PLIST_FILE_NAME).toBe("APIObservability-Info.plist");
  });
});
