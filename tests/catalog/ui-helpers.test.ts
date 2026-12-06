import { describe, expect, it } from "vitest";
import { GRID_COLUMNS, listVariant } from "@/components/catalog/card-variant";
import { HERO_AUTOPLAY_MS, shouldAutoplay, swipeStep, wrapIndex } from "@/components/catalog/carousel";
import { genreHue, parseView, withView } from "@/components/catalog/catalog-view";
import { isNavActive, NAV_ITEMS } from "@/components/layout/nav-shared";
import { buildFeaturedQuery } from "@/lib/catalog";

describe("listVariant", () => {
  it("uses posters only when every movie has one", () => {
    expect(listVariant([{ posterUrl: "a" }, { posterUrl: "b" }])).toBe("poster");
    expect(listVariant([{ posterUrl: "a" }, { posterUrl: null }])).toBe("landscape");
    expect(listVariant([])).toBe("landscape");
  });
  it("has grid columns for both shapes", () => {
    expect(GRID_COLUMNS.poster).toContain("grid-cols-2");
    expect(GRID_COLUMNS.landscape).toContain("grid-cols-1");
  });
});

describe("carousel", () => {
  it("turns a horizontal swipe into a slide step and ignores scrolls and taps", () => {
    expect(swipeStep(-80, 10)).toBe(1);
    expect(swipeStep(80, -10)).toBe(-1);
    expect(swipeStep(20, 0)).toBe(0);
    expect(swipeStep(-60, 70)).toBe(0);
    expect(swipeStep(0, 0)).toBe(0);
  });
  it("wraps indexes both ways", () => {
    expect(wrapIndex(0, 5)).toBe(0);
    expect(wrapIndex(5, 5)).toBe(0);
    expect(wrapIndex(-1, 5)).toBe(4);
    expect(wrapIndex(-6, 5)).toBe(4);
    expect(wrapIndex(12, 5)).toBe(2);
  });
  it("is safe on empty / bad input", () => {
    expect(wrapIndex(3, 0)).toBe(0);
    expect(wrapIndex(Number.NaN, 4)).toBe(0);
    expect(wrapIndex(1.7, 4)).toBe(1);
  });
  it("autoplays only with several slides and nothing pausing it", () => {
    const base = { count: 3, paused: false, reducedMotion: false, hidden: false };
    expect(shouldAutoplay(base)).toBe(true);
    expect(shouldAutoplay({ ...base, count: 1 })).toBe(false);
    expect(shouldAutoplay({ ...base, paused: true })).toBe(false);
    expect(shouldAutoplay({ ...base, reducedMotion: true })).toBe(false);
    expect(shouldAutoplay({ ...base, hidden: true })).toBe(false);
    expect(HERO_AUTOPLAY_MS).toBeGreaterThanOrEqual(5000);
  });
});

describe("catalog view helpers", () => {
  it("parses the view param", () => {
    expect(parseView("list")).toBe("list");
    expect(parseView(["list", "grid"])).toBe("list");
    expect(parseView("grid")).toBe("grid");
    expect(parseView(undefined)).toBe("grid");
    expect(parseView("<script>")).toBe("grid");
  });
  it("adds view=list with the right separator", () => {
    expect(withView("/movies", "list")).toBe("/movies?view=list");
    expect(withView("/movies?sort=popular", "list")).toBe("/movies?sort=popular&view=list");
    expect(withView("/movies?q=a", "grid")).toBe("/movies?q=a");
  });
  it("gives each genre a stable hue", () => {
    expect(genreHue("hoat-hinh")).toBe(genreHue("hoat-hinh"));
    for (const s of ["", "hai", "kinh-di", "hoat-hinh"]) {
      const h = genreHue(s);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThan(360);
    }
  });
});

describe("isNavActive", () => {
  const [home, , popular] = NAV_ITEMS;
  const catalog = { href: "/movies", match: "prefix" as const };
  it("matches home exactly", () => {
    expect(isNavActive("/", home)).toBe(true);
    expect(isNavActive("/movies", home)).toBe(false);
  });
  it("matches the catalog and its detail pages, not look-alikes", () => {
    expect(isNavActive("/movies", catalog)).toBe(true);
    expect(isNavActive("/movies/spring", catalog)).toBe(true);
    expect(isNavActive("/moviesx", catalog)).toBe(false);
  });
  it("never highlights query-only links or unknown paths", () => {
    expect(isNavActive("/movies", popular)).toBe(false);
    expect(isNavActive(null, catalog)).toBe(false);
  });
});

describe("buildFeaturedQuery", () => {
  it("only picks ACTIVE movies, backdrop ones when asked, most viewed first", () => {
    const q = buildFeaturedQuery(5, true);
    expect(q.where).toMatchObject({ status: "ACTIVE", backdropUrl: { not: null } });
    expect(q.orderBy[0]).toEqual({ viewCount: "desc" });
    expect(q.take).toBe(5);
    expect(buildFeaturedQuery(5, false).where).toEqual({ status: "ACTIVE", videoKind: "MOVIE" });
  });
  it("clamps the slide count", () => {
    expect(buildFeaturedQuery(0, true).take).toBe(1);
    expect(buildFeaturedQuery(99, true).take).toBe(10);
    expect(buildFeaturedQuery(Number.NaN, true).take).toBe(1);
  });
});
