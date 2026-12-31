import { beforeEach, describe, expect, it, vi } from "vitest";

// Only the URL and method are checked here; no network request is made.
vi.mock("./client", () => ({ apiRequest: vi.fn().mockResolvedValue({ deleted: 1 }) }));

import { apiRequest } from "./client";
import { deletePlayerPlayback, deletePlayerUserPlaybacks } from "./player-observer";

describe("Player Observer delete calls", () => {
  beforeEach(() => vi.mocked(apiRequest).mockClear());

  it("deletes one playback with DELETE", async () => {
    await deletePlayerPlayback("p1", "6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f");
    expect(apiRequest).toHaveBeenCalledWith(
      "/api/v1/player/projects/p1/playbacks/6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f",
      { method: "DELETE" },
    );
  });

  it("URL-encodes the user key (emails, slashes)", async () => {
    await deletePlayerUserPlaybacks("p1", { userKey: "priya@example.com/x", platform: "android" });
    expect(apiRequest).toHaveBeenCalledWith(
      "/api/v1/player/projects/p1/users/priya%40example.com%2Fx/playbacks?platform=android",
      { method: "DELETE" },
    );
  });
});
