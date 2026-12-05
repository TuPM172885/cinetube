import { describe, expect, it } from "vitest";
import { chunkRanges, episodeWindow, rangeOf, shortEpisodeLabel } from "@/components/series/episode-ui";
import { DEFAULT_PREFS, parsePrefs } from "@/components/player/watch-prefs";
import { isNavActive } from "@/components/layout/nav-shared";

const ep = (seasonFrom: number | null, episodeFrom: number | null, episodeTo = episodeFrom) => ({
  videoKind: "EPISODE",
  seasonFrom,
  seasonTo: seasonFrom,
  episodeFrom,
  episodeTo,
});

describe("shortEpisodeLabel", () => {
  it("abbreviates episodes", () => {
    expect(shortEpisodeLabel(ep(5, 9))).toBe("M5 · T9");
    expect(shortEpisodeLabel(ep(null, 9))).toBe("Tập 9");
    expect(shortEpisodeLabel(ep(5, 9), false)).toBe("Tập 9");
    expect(shortEpisodeLabel(ep(2, 3, 5))).toBe("M2 · T3–5");
  });
  it("falls back to the long label for other kinds", () => {
    expect(shortEpisodeLabel({ videoKind: "SEASON", seasonFrom: 11, seasonTo: 11, episodeFrom: null, episodeTo: null })).toBe(
      "Mùa 11 (trọn mùa)",
    );
  });
});

describe("episodeWindow", () => {
  const items = Array.from({ length: 30 }, (_, i) => i);
  it("returns everything when short", () => {
    expect(episodeWindow([1, 2, 3], 1)).toEqual([1, 2, 3]);
  });
  it("centres on the index with before/after", () => {
    expect(episodeWindow(items, 10, 2, 3)).toEqual([8, 9, 10, 11, 12, 13]);
  });
  it("keeps its size at both ends", () => {
    expect(episodeWindow(items, 0, 2, 3)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(episodeWindow(items, 29, 2, 3)).toEqual([24, 25, 26, 27, 28, 29]);
    expect(episodeWindow(items, -1, 2, 3)).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

describe("chunkRanges / rangeOf", () => {
  it("splits into labelled ranges", () => {
    expect(chunkRanges(0)).toEqual([]);
    expect(chunkRanges(120, 50).map((r) => r.label)).toEqual(["1–50", "51–100", "101–120"]);
    expect(chunkRanges(51, 50).at(-1)).toEqual({ from: 50, to: 50, label: "51" });
  });
  it("finds the range of an index", () => {
    const r = chunkRanges(120, 50);
    expect(rangeOf(r, 0)).toBe(0);
    expect(rangeOf(r, 75)).toBe(1);
    expect(rangeOf(r, 119)).toBe(2);
    expect(rangeOf(r, -1)).toBe(0);
  });
});

describe("parsePrefs", () => {
  it("defaults when missing or broken", () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs("{oops")).toEqual(DEFAULT_PREFS);
    expect(DEFAULT_PREFS.autoDim).toBe(true);
  });
  it("keeps valid booleans and ignores junk", () => {
    expect(parsePrefs(JSON.stringify({ autoDim: false, theater: "yes", autoNext: false }))).toEqual({
      autoDim: false,
      theater: false,
      autoNext: false,
    });
  });
});

describe("bottom nav matching", () => {
  it("marks /series and its children active, not /", () => {
    expect(isNavActive("/series/abc", { href: "/series", match: "prefix" })).toBe(true);
    expect(isNavActive("/series/abc", { href: "/", match: "exact" })).toBe(false);
    expect(isNavActive("/movies", { href: "/movies#filter-q", match: "none" })).toBe(false);
  });
});
