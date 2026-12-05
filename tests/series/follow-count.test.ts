import { describe, expect, it } from "vitest";
import { countNewEpisodes } from "@/lib/series/follow-count";

describe("countNewEpisodes", () => {
  it("counts episodes made public after each follower's last visit", () => {
    const follows = [
      { seriesId: "a", lastSeenAt: new Date("2026-12-01T10:00:00Z") },
      { seriesId: "b", lastSeenAt: new Date("2026-12-04T10:00:00Z") },
    ];
    const eps = [
      { seriesId: "a", seriesConfirmedAt: new Date("2026-12-02T00:00:00Z") },
      { seriesId: "a", seriesConfirmedAt: new Date("2026-12-03T00:00:00Z") },
      { seriesId: "a", seriesConfirmedAt: new Date("2026-12-01T10:00:00Z") }, // same instant: already seen
      { seriesId: "b", seriesConfirmedAt: new Date("2026-12-03T00:00:00Z") }, // before b's visit
      { seriesId: "c", seriesConfirmedAt: new Date("2026-12-05T00:00:00Z") }, // not followed
      { seriesId: "a", seriesConfirmedAt: null },
    ];
    const counts = countNewEpisodes(follows, eps);
    expect(Object.fromEntries(counts)).toEqual({ a: 2 });
  });
});
