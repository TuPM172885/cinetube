import { describe, expect, it } from "vitest";
import { episodeLabel, episodeNav, groupEpisodes, type EpisodeVideo } from "@/lib/series/group";

let n = 0;
function v(p: Partial<EpisodeVideo>): EpisodeVideo {
  n++;
  return {
    id: `v${n}`,
    slug: `v${n}`,
    title: `Video ${n}`,
    youtubeId: `yt${n}`,
    thumbnailUrl: "",
    durationSec: 1800,
    publishedAt: new Date(2026, 10, n),
    channelId: "UCa",
    channelTitle: "Kênh A",
    viewCount: 100,
    videoKind: "EPISODE",
    seasonFrom: null,
    seasonTo: null,
    episodeFrom: null,
    episodeTo: null,
    ...p,
  };
}

describe("groupEpisodes", () => {
  it("orders seasons and episodes, and merges copies from several channels", () => {
    const a7 = v({ id: "a7", seasonFrom: 5, episodeFrom: 7, viewCount: 131_000, channelTitle: "Thảo Lác" });
    const b7 = v({ id: "b7", seasonFrom: 5, episodeFrom: 7, viewCount: 9_000, channelTitle: "Giấc Mộng Tu Tiên" });
    const b8 = v({ id: "b8", seasonFrom: 5, episodeFrom: 8, channelTitle: "Giấc Mộng Tu Tiên" });
    const a6 = v({ id: "a6", seasonFrom: 5, episodeFrom: 6 });
    const p4 = v({ id: "p4", videoKind: "SEASON", seasonFrom: 4, seasonTo: 4 });
    const comp = v({ id: "c", videoKind: "COMPILATION", seasonFrom: 1, seasonTo: 3 });
    const g = groupEpisodes([b8, a7, comp, b7, a6, p4]);

    expect(g.seasons.map((s) => s.season)).toEqual([4, 5]);
    const s5 = g.seasons[1];
    expect(s5.episodes.map((e) => e.episode)).toEqual([6, 7, 8]);
    expect(s5.episodes[1].primary.id).toBe("a7"); // most viewed copy wins
    expect(s5.episodes[1].alternates.map((x) => x.id)).toEqual(["b7"]);
    expect(g.compilations.map((x) => x.id)).toEqual(["c"]);
    // Season 4 has no episodes: its full video is part of the viewing order.
    expect(g.playOrder.map((x) => x.id)).toEqual(["p4", "a6", "a7", "b8"]);
  });

  it("keeps a full-season video out of the play order when the season has episodes", () => {
    const full = v({ id: "full2", videoKind: "SEASON", seasonFrom: 2, seasonTo: 2 });
    const e1 = v({ id: "e1", seasonFrom: 2, episodeFrom: 1 });
    const g = groupEpisodes([full, e1]);
    expect(g.playOrder.map((x) => x.id)).toEqual(["e1"]);
    expect(g.seasons[0].full.map((x) => x.id)).toEqual(["full2"]);
  });

  it("puts episodes without a season in season 1 and episode ranges in compilations", () => {
    const g = groupEpisodes([
      v({ id: "t447", episodeFrom: 447 }),
      v({ id: "range", videoKind: "COMPILATION", episodeFrom: 1, episodeTo: 133 }),
      v({ id: "solo", videoKind: "STANDALONE" }),
    ]);
    expect(g.seasons).toHaveLength(1);
    expect(g.seasons[0]).toMatchObject({ season: 1, episodes: [{ episode: 447 }] });
    expect(g.compilations.map((x) => x.id)).toEqual(["range", "solo"]);
  });

  it("breaks view-count ties by the earliest upload", () => {
    const late = v({ id: "late", seasonFrom: 1, episodeFrom: 1, publishedAt: new Date(2026, 11, 2) });
    const early = v({ id: "early", seasonFrom: 1, episodeFrom: 1, publishedAt: new Date(2026, 11, 1) });
    expect(groupEpisodes([late, early]).seasons[0].episodes[0].primary.id).toBe("early");
  });
});

describe("episodeNav", () => {
  const e1 = v({ id: "n1", seasonFrom: 1, episodeFrom: 1 });
  const e2 = v({ id: "n2", seasonFrom: 1, episodeFrom: 2, viewCount: 500 });
  const e2b = v({ id: "n2b", seasonFrom: 1, episodeFrom: 2, viewCount: 1 });
  const e3 = v({ id: "n3", seasonFrom: 1, episodeFrom: 3 });
  const comp = v({ id: "nc", videoKind: "COMPILATION", seasonFrom: 1, seasonTo: 2 });
  const g = groupEpisodes([e1, e2, e2b, e3, comp]);

  it("finds previous and next episodes", () => {
    expect(episodeNav(g, "n2")).toMatchObject({ index: 1, prev: { id: "n1" }, next: { id: "n3" } });
    expect(episodeNav(g, "n1").prev).toBeNull();
    expect(episodeNav(g, "n3").next).toBeNull();
  });

  it("treats a backup copy like its episode", () => {
    expect(episodeNav(g, "n2b")).toMatchObject({ index: 1, prev: { id: "n1" }, next: { id: "n3" } });
  });

  it("has no neighbours for compilations", () => {
    expect(episodeNav(g, "nc")).toEqual({ index: -1, prev: null, next: null });
  });
});

describe("episodeLabel", () => {
  it.each([
    [{ videoKind: "EPISODE", seasonFrom: 5, seasonTo: 5, episodeFrom: 9, episodeTo: 9 }, "Mùa 5 · Tập 9"],
    [{ videoKind: "EPISODE", seasonFrom: null, seasonTo: null, episodeFrom: 447, episodeTo: 447 }, "Tập 447"],
    [{ videoKind: "SEASON", seasonFrom: 11, seasonTo: 11, episodeFrom: null, episodeTo: null }, "Mùa 11 (trọn mùa)"],
    [{ videoKind: "COMPILATION", seasonFrom: 1, seasonTo: 4, episodeFrom: null, episodeTo: null }, "Mùa 1–4"],
    [{ videoKind: "COMPILATION", seasonFrom: null, seasonTo: null, episodeFrom: 1, episodeTo: 83 }, "Tập 1–83"],
    [{ videoKind: "COMPILATION", seasonFrom: 2, seasonTo: 2, episodeFrom: 3, episodeTo: 5 }, "Mùa 2 · Tập 3–5"],
    [{ videoKind: "COMPILATION", seasonFrom: null, seasonTo: null, episodeFrom: null, episodeTo: null }, "Trọn bộ"],
    [{ videoKind: "STANDALONE", seasonFrom: null, seasonTo: null, episodeFrom: null, episodeTo: null }, "Bản đầy đủ"],
  ])("%o → %s", (input, label) => {
    expect(episodeLabel(input)).toBe(label);
  });
});
