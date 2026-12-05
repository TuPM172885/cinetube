import { describe, expect, it } from "vitest";
import { planAutoConfirm, type AutoCandidate, type ConfirmedEpisode } from "@/lib/series/auto-confirm";

const ep = (id: string, episodeFrom: number, extra: Partial<AutoCandidate> = {}): AutoCandidate => ({
  id,
  seriesId: "s1",
  seriesGuessBy: "ALIAS",
  videoKind: "EPISODE",
  seasonFrom: 1,
  episodeFrom,
  episodeTo: episodeFrom,
  ...extra,
});
const done = (episodeFrom: number, seasonFrom = 1, seriesId = "s1"): ConfirmedEpisode => ({ seriesId, seasonFrom, episodeFrom });

describe("planAutoConfirm", () => {
  it("confirms the next episode, and a run of consecutive ones in one pass", () => {
    expect(planAutoConfirm([ep("c", 4), ep("a", 2), ep("b", 3)], [done(1)])).toEqual(["a", "b", "c"]);
  });

  it("stops at a gap", () => {
    expect(planAutoConfirm([ep("a", 2), ep("c", 4)], [done(1)])).toEqual(["a"]);
  });

  it("never confirms a series no admin has confirmed yet", () => {
    expect(planAutoConfirm([ep("a", 1), ep("b", 2)], [])).toEqual([]);
  });

  it("leaves AI guesses, compilations, ranges and duplicates for review", () => {
    const candidates = [
      ep("ai", 2, { seriesGuessBy: "AI" }),
      ep("comp", 2, { videoKind: "COMPILATION" }),
      ep("range", 2, { episodeTo: 3 }),
      ep("dup", 1),
    ];
    expect(planAutoConfirm(candidates, [done(1)])).toEqual([]);
  });

  it("accepts only one of two copies of the same new episode", () => {
    expect(planAutoConfirm([ep("a", 2), ep("b", 2)], [done(1)])).toEqual(["a"]);
  });

  it("starts the next season at episode 1, but not a season further on", () => {
    expect(planAutoConfirm([ep("s2", 1, { seasonFrom: 2 })], [done(1), done(2)])).toEqual(["s2"]);
    expect(planAutoConfirm([ep("s3", 1, { seasonFrom: 3 })], [done(1)])).toEqual([]);
    expect(planAutoConfirm([ep("s2e2", 2, { seasonFrom: 2 })], [done(1)])).toEqual([]);
  });

  it("treats a missing season as season 1 and keeps series apart", () => {
    expect(planAutoConfirm([ep("a", 2, { seasonFrom: null })], [done(1, 1)])).toEqual(["a"]);
    expect(planAutoConfirm([ep("x", 2, { seriesId: "s2" })], [done(1)])).toEqual([]);
  });
});
