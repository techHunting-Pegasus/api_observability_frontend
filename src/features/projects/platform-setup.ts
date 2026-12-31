import type { Platform } from "@/lib/platforms";
import { AI_GUIDE_FILE_NAME, AI_GUIDE_PROMPT, buildAiIntegrationGuide } from "@/features/setup-guide/ai-integration-guide";
import {
  ANDROID_AI_GUIDE_FILE_NAME,
  ANDROID_AI_GUIDE_PROMPT,
  buildAndroidAiGuide,
} from "@/features/setup-guide/android/android-ai-guide";
import { ANDROID_CONFIG_FILE_NAME, androidConfig } from "@/features/setup-guide/android/android-snippets";
import { INFO_PLIST_FILE_NAME, infoPlist } from "@/features/setup-guide/guide-snippets";

/** What a guide is filled with: the project's values and its Settings switches. */
export interface AiGuideSource {
  apiKey: string;
  baseUrl: string;
  projectName: string;
  /** Bundle ID or package name. */
  appIdentifier: string;
  sourceUploadEnabled: boolean;
  generatedAt: Date;
}

/** Everything the "Add platform" flow and the Apps section say differently per platform. */
export interface PlatformSetup {
  /** What the store calls the app's ID. */
  appIdLabel: string;
  appIdExample: string;
  appIdHint: string;
  configFile: {
    name: string;
    mimeType: string;
    build: (values: { apiKey: string; baseUrl: string }) => string;
    whereToPut: string;
  };
  /** The Markdown file an AI coding agent follows to add the SDK. */
  aiGuide: {
    fileName: string;
    prompt: string;
    build: (input: AiGuideSource) => string;
    /** One sentence for the Settings page: what the agent sets up. */
    covers: string;
  };
}

/**
 * One entry per platform (Strategy pattern): screens look their texts and files
 * up here, so a new platform such as web is one more entry, not new `if`s.
 */
export const PLATFORM_SETUP: Record<Platform, PlatformSetup> = {
  ios: {
    appIdLabel: "Bundle ID",
    appIdExample: "com.company.app",
    appIdHint: "Xcode → your app target → General → Bundle Identifier.",
    configFile: {
      name: INFO_PLIST_FILE_NAME,
      mimeType: "application/xml",
      build: infoPlist,
      whereToPut: "Drag it into your Xcode project.",
    },
    aiGuide: {
      fileName: AI_GUIDE_FILE_NAME,
      prompt: AI_GUIDE_PROMPT,
      build: ({ appIdentifier, ...input }) => buildAiIntegrationGuide({ ...input, bundleId: appIdentifier }),
      covers:
        "package, plist, start code, API logs, analytics, crashes with dSYM upload, performance, source upload and Release Monitor",
    },
  },
  android: {
    appIdLabel: "Package name",
    appIdExample: "com.company.app",
    appIdHint: "applicationId in app/build.gradle(.kts).",
    configFile: {
      name: ANDROID_CONFIG_FILE_NAME,
      mimeType: "application/json",
      build: androidConfig,
      whereToPut: "Put it in app/src/main/assets/.",
    },
    aiGuide: {
      fileName: ANDROID_AI_GUIDE_FILE_NAME,
      prompt: ANDROID_AI_GUIDE_PROMPT,
      build: buildAndroidAiGuide,
      covers:
        "library, config file, start code, API logs, analytics, crashes with mapping upload, performance, player, source upload and Release Monitor",
    },
  },
};
