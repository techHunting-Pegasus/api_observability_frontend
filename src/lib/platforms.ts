/**
 * Platforms a project can hold. To add one (for example web), add it here and
 * give it a config file and a setup guide in features/projects/platform-setup.tsx.
 */
export const PLATFORMS = ["ios", "android"] as const;
export type Platform = (typeof PLATFORMS)[number];

/** What links and records made before Android support mean. */
export const DEFAULT_PLATFORM: Platform = "ios";

export function isPlatform(value: unknown): value is Platform {
  return PLATFORMS.includes(value as Platform);
}

/** One user of a project. The same user ID on iOS and on Android is two users. */
export interface UserRef {
  userKey: string;
  platform: Platform;
}

/**
 * A user as one part of the URL: "user-7" (iOS, so old links keep working) or
 * "android:user-7". An iOS user whose own ID looks like that gets "ios:" in front.
 */
export function userToUrlPart({ userKey, platform }: UserRef): string {
  const needsPrefix = platform !== DEFAULT_PLATFORM || hasPlatformPrefix(userKey);
  return encodeURIComponent(needsPrefix ? `${platform}:${userKey}` : userKey);
}

/** Reverse of userToUrlPart, for an already decoded part. */
export function userFromUrlPart(part: string): UserRef {
  if (!hasPlatformPrefix(part)) return { userKey: part, platform: DEFAULT_PLATFORM };
  const separator = part.indexOf(":");
  return { platform: part.slice(0, separator) as Platform, userKey: part.slice(separator + 1) };
}

function hasPlatformPrefix(text: string): boolean {
  return PLATFORMS.some((platform) => text.startsWith(`${platform}:`));
}
