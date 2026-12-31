import { describe, expect, it } from "vitest";
import { userFromUrlPart, userToUrlPart, type UserRef } from "./platforms";

/** What Next.js hands to the page: the decoded URL part. */
const roundTrip = (user: UserRef) => userFromUrlPart(decodeURIComponent(userToUrlPart(user)));

describe("user in the URL", () => {
  it("keeps iOS links as they were before Android", () => {
    expect(userToUrlPart({ userKey: "user-7", platform: "ios" })).toBe("user-7");
    expect(userFromUrlPart("user-7")).toEqual({ userKey: "user-7", platform: "ios" });
  });

  it("round-trips Android users and odd IDs", () => {
    const users: UserRef[] = [
      { userKey: "user-7", platform: "android" },
      { userKey: "a:b/c@d.co", platform: "android" },
      { userKey: "a:b", platform: "ios" },
      { userKey: "android:user-7", platform: "ios" },
    ];
    for (const user of users) expect(roundTrip(user)).toEqual(user);
  });
});
