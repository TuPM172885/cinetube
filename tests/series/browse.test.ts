import { describe, expect, it } from "vitest";
import {
  browseHref,
  browseSeries,
  DEFAULT_BROWSE,
  featuredSeries,
  foldSearch,
  hasActiveFilters,
  normalizeBrowseParams,
  seriesFormat,
  sortSeries,
  storySeconds,
  toggleTag,
  type SeriesIndexItem,
} from "@/lib/series/browse";

const NOW = Date.UTC(2026, 11, 6);
const DAY = 24 * 3600 * 1000;
const H = 3600;

function item(over: Partial<SeriesIndexItem> & { id: string }): SeriesIndexItem {
  return {
    slug: over.id,
    title: over.id,
    status: "ONGOING",
    ageWarning: false,
    imageUrl: "https://i.ytimg.com/x.jpg",
    isPoster: false,
    videoCount: 1,
    latestAt: new Date(NOW - 30 * DAY),
    latestLabel: "",
    format: "full",
    totalSec: 3 * H,
    views: 0,
    tags: [],
    searchText: foldSearch(over.title ?? over.id),
    ...over,
  };
}

const ALL = [
  item({ id: "a", title: "Hệ Thống Điểm Danh", tags: ["tu-tien", "he-thong"], totalSec: 1.5 * H, views: 500, latestAt: new Date(NOW - 2 * DAY) }),
  item({ id: "b", title: "Mạt Thế Pháo Đài", tags: ["mat-the", "xay-dung"], format: "multi", totalSec: 12 * H, views: 900 }),
  item({ id: "c", title: "Tạp Dịch Ngũ Linh Căn", tags: ["tu-tien", "nghich-tap"], totalSec: 6 * H, views: 100, latestAt: new Date(NOW - 10 * DAY) }),
  item({ id: "d", title: "Chàng Rể Vương Gia", tags: ["co-dai", "chang-re", "he-thong"], format: "multi", totalSec: 4 * H, views: 300 }),
];

describe("normalizeBrowseParams / browseHref", () => {
  it("parses and validates every field", () => {
    expect(normalizeBrowseParams({ q: "  hệ   thống ", format: "multi", tag: "he-thong,tu-tien", len: "5-10", sort: "long", page: "3" })).toEqual({
      q: "hệ thống",
      format: "multi",
      tags: ["tu-tien", "he-thong"],
      len: "5-10",
      sort: "long",
      page: 3,
    });
  });

  it("falls back to defaults on junk", () => {
    expect(normalizeBrowseParams({ format: "x", len: "9", sort: "rating", page: "-1", tag: "zzz" })).toEqual(DEFAULT_BROWSE);
  });

  it("round-trips through the URL, dropping defaults", () => {
    const p = normalizeBrowseParams({ format: "full", tag: "vong-du", sort: "popular", page: "2" });
    expect(browseHref(p)).toBe("/?format=full&tag=vong-du&sort=popular&page=2");
    expect(browseHref(DEFAULT_BROWSE)).toBe("/");
    expect(browseHref(p, { page: 1, format: "" }, "#tat-ca")).toBe("/?tag=vong-du&sort=popular#tat-ca");
    expect(normalizeBrowseParams(Object.fromEntries(new URLSearchParams(browseHref(p).slice(2))))).toEqual(p);
  });

  it("hasActiveFilters ignores sort and page", () => {
    expect(hasActiveFilters({ ...DEFAULT_BROWSE, sort: "title", page: 4 })).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_BROWSE, len: "lt2" })).toBe(true);
  });
});

describe("browseSeries", () => {
  const run = (raw: Record<string, string>) => browseSeries(ALL, normalizeBrowseParams(raw), NOW, 2);

  it("lists everything newest first, paged", () => {
    const r = run({});
    expect(r.total).toBe(4);
    expect(r.pageCount).toBe(2);
    expect(r.items.map((s) => s.id)).toEqual(["a", "c"]);
  });

  it("filters by format, including 'new this week'", () => {
    expect(run({ format: "multi" }).total).toBe(2);
    expect(run({ format: "new" }).items.map((s) => s.id)).toEqual(["a"]);
  });

  it("filters labels: OR within a group, AND across groups", () => {
    expect(run({ tag: "tu-tien,co-dai" }).total).toBe(3);
    expect(run({ tag: "tu-tien,he-thong" }).items.map((s) => s.id)).toEqual(["a"]);
  });

  it("filters by whole-story length", () => {
    expect(run({ len: "lt2" }).items.map((s) => s.id)).toEqual(["a"]);
    expect(run({ len: "2-5" }).items.map((s) => s.id)).toEqual(["d"]);
    expect(run({ len: "gt10" }).items.map((s) => s.id)).toEqual(["b"]);
  });

  it("searches without diacritics", () => {
    expect(run({ q: "tap dich" }).items.map((s) => s.id)).toEqual(["c"]);
    expect(run({ q: "Mạt thế" }).items.map((s) => s.id)).toEqual(["b"]);
    expect(run({ q: "khong co" }).total).toBe(0);
  });

  it("counts what each label and format would give", () => {
    const r = run({ tag: "tu-tien" });
    expect(r.tagCounts["he-thong"]).toBe(1); // tu-tien AND he-thong
    expect(r.tagCounts["co-dai"]).toBe(3); // tu-tien OR co-dai
    expect(r.tagCounts["mat-the"]).toBe(3);
    expect(r.formatCounts[""]).toBe(2);
    expect(r.formatCounts["multi"]).toBe(0);
  });
});

describe("sortSeries / featuredSeries", () => {
  it("sorts by views, length and Vietnamese title order", () => {
    expect(sortSeries(ALL, "popular").map((s) => s.id)).toEqual(["b", "a", "d", "c"]);
    expect(sortSeries(ALL, "long").map((s) => s.id)).toEqual(["b", "c", "d", "a"]);
    expect(sortSeries(ALL, "title").map((s) => s.title)).toEqual(["Chàng Rể Vương Gia", "Hệ Thống Điểm Danh", "Mạt Thế Pháo Đài", "Tạp Dịch Ngũ Linh Căn"]);
  });

  it("features the most watched recent series with art", () => {
    expect(featuredSeries(ALL, NOW, 2).map((s) => s.id)).toEqual(["b", "a"]);
    expect(featuredSeries([...ALL, item({ id: "e", imageUrl: "", views: 99999 })], NOW, 1).map((s) => s.id)).toEqual(["b"]);
  });
});

describe("helpers", () => {
  it("storySeconds does not double-count compilations", () => {
    expect(storySeconds([{ durationSec: 100, videoKind: "EPISODE" }, { durationSec: 200, videoKind: "SEASON" }, { durationSec: 250, videoKind: "COMPILATION" }])).toBe(300);
    expect(storySeconds([{ durationSec: 100, videoKind: "SEASON" }, { durationSec: 900, videoKind: "COMPILATION" }])).toBe(900);
  });

  it("seriesFormat: only standalone videos make a 'full' story", () => {
    expect(seriesFormat(["STANDALONE"])).toBe("full");
    expect(seriesFormat(["STANDALONE", "SEASON"])).toBe("multi");
    expect(seriesFormat([])).toBe("multi");
  });

  it("toggleTag adds and removes", () => {
    expect(toggleTag(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleTag(["a", "b"], "a")).toEqual(["b"]);
  });

  it("foldSearch strips diacritics and đ", () => {
    expect(foldSearch("Đế Thể Bất Bại!")).toBe("de the bat bai");
  });
});
