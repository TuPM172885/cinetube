// Home catalog of AI series (pure — unit tested): URL params, filtering, sorting, paging and chip counts.
// The data comes from getSeriesIndex() (./catalog), cached as a whole: with a few hundred series,
// filtering in memory is cheaper than a query per filter combination.
import { PAGE_SIZE } from "@/lib/constants";
import { matchesTagFilter, parseTagParam, TAG_DEFS } from "./tags";

export type SeriesFormat = "full" | "multi";

/** One series as the home grid needs it (built by getSeriesIndex). */
export type SeriesIndexItem = {
  id: string;
  slug: string;
  title: string;
  status: string;
  ageWarning: boolean;
  imageUrl: string;
  isPoster: boolean;
  videoCount: number;
  latestAt: Date;
  latestLabel: string;
  /** "full": one video tells the whole story (STANDALONE only); "multi": parts/episodes/compilations. */
  format: SeriesFormat;
  /** Watch time of the whole story in seconds (compilations not double-counted). */
  totalSec: number;
  views: number;
  /** Label slugs in list order. */
  tags: string[];
  /** Folded title + aliases + video titles, for search. */
  searchText: string;
};

export const FORMAT_OPTIONS = [
  { value: "", label: "Tất cả" },
  { value: "full", label: "Trọn bộ" },
  { value: "multi", label: "Nhiều phần" },
  { value: "new", label: "Có tập mới tuần này" },
] as const;
export type FormatFilter = (typeof FORMAT_OPTIONS)[number]["value"];

export const LENGTH_OPTIONS = [
  { value: "", label: "Mọi độ dài", min: 0, max: Infinity },
  { value: "lt2", label: "Dưới 2 giờ", min: 0, max: 2 * 3600 },
  { value: "2-5", label: "2–5 giờ", min: 2 * 3600, max: 5 * 3600 },
  { value: "5-10", label: "5–10 giờ", min: 5 * 3600, max: 10 * 3600 },
  { value: "gt10", label: "Trên 10 giờ", min: 10 * 3600, max: Infinity },
] as const;
export type LengthFilter = (typeof LENGTH_OPTIONS)[number]["value"];

export const BROWSE_SORTS = [
  { value: "new", label: "Mới cập nhật" },
  { value: "popular", label: "Xem nhiều" },
  { value: "long", label: "Dài nhất" },
  { value: "title", label: "Tên A–Z" },
] as const;
export type BrowseSort = (typeof BROWSE_SORTS)[number]["value"];

/** "Có tập mới tuần này": newest public video at most this old. */
export const NEW_WITHIN_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_QUERY = 100;

export type BrowseParams = {
  q: string;
  format: FormatFilter;
  tags: string[];
  len: LengthFilter;
  sort: BrowseSort;
  page: number;
};

export const DEFAULT_BROWSE: BrowseParams = { q: "", format: "", tags: [], len: "", sort: "new", page: 1 };

type Raw = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const pick = <T extends string>(v: string, options: readonly { value: T }[], fallback: T): T =>
  options.some((o) => o.value === v) ? (v as T) : fallback;

export function normalizeBrowseParams(raw: Raw = {}): BrowseParams {
  const pageNum = Number.parseInt(first(raw.page), 10);
  return {
    q: first(raw.q).normalize("NFC").replace(/\s+/g, " ").trim().slice(0, MAX_QUERY),
    format: pick(first(raw.format), FORMAT_OPTIONS, ""),
    tags: parseTagParam(raw.tag),
    len: pick(first(raw.len), LENGTH_OPTIONS, ""),
    sort: pick(first(raw.sort), BROWSE_SORTS, "new"),
    page: Number.isInteger(pageNum) && pageNum >= 1 ? Math.min(pageNum, 10_000) : 1,
  };
}

/** Home URL for these params (defaults dropped). Overrides that change a filter should pass page: 1. */
export function browseHref(params: BrowseParams, overrides: Partial<BrowseParams> = {}, hash = ""): string {
  const p = { ...params, ...overrides };
  const sp = new URLSearchParams();
  if (p.q) sp.set("q", p.q);
  if (p.format) sp.set("format", p.format);
  if (p.tags.length) sp.set("tag", p.tags.join(","));
  if (p.len) sp.set("len", p.len);
  if (p.sort !== "new") sp.set("sort", p.sort);
  if (p.page > 1) sp.set("page", String(p.page));
  const qs = sp.toString();
  return `/${qs ? `?${qs}` : ""}${hash}`;
}

export function hasActiveFilters(p: BrowseParams): boolean {
  return Boolean(p.q || p.format || p.tags.length || p.len);
}

/** Lower-case, no diacritics, đ → d: "Hệ Thống" and "he thong" both find a series. */
export function foldSearch(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function toggleTag(selected: readonly string[], slug: string): string[] {
  return selected.includes(slug) ? selected.filter((s) => s !== slug) : [...selected, slug];
}

function matchesFormat(item: SeriesIndexItem, format: FormatFilter, now: number): boolean {
  if (format === "new") return now - item.latestAt.getTime() <= NEW_WITHIN_MS;
  return !format || item.format === format;
}

function matchesLength(item: SeriesIndexItem, len: LengthFilter): boolean {
  const o = LENGTH_OPTIONS.find((x) => x.value === len)!;
  return item.totalSec >= o.min && item.totalSec < o.max;
}

function matchesQuery(item: SeriesIndexItem, q: string): boolean {
  const terms = foldSearch(q).split(" ").filter(Boolean);
  return terms.every((t) => item.searchText.includes(t));
}

export function matchesBrowse(item: SeriesIndexItem, p: Pick<BrowseParams, "q" | "format" | "tags" | "len">, now: number): boolean {
  return (
    matchesFormat(item, p.format, now) &&
    matchesLength(item, p.len) &&
    matchesTagFilter(item.tags, p.tags) &&
    (!p.q || matchesQuery(item, p.q))
  );
}

const collator = new Intl.Collator("vi", { sensitivity: "base", numeric: true });

export function sortSeries(items: SeriesIndexItem[], sort: BrowseSort): SeriesIndexItem[] {
  const byNew = (a: SeriesIndexItem, b: SeriesIndexItem) => b.latestAt.getTime() - a.latestAt.getTime() || a.id.localeCompare(b.id);
  const cmp: Record<BrowseSort, (a: SeriesIndexItem, b: SeriesIndexItem) => number> = {
    new: byNew,
    popular: (a, b) => b.views - a.views || byNew(a, b),
    long: (a, b) => b.totalSec - a.totalSec || byNew(a, b),
    title: (a, b) => collator.compare(a.title, b.title) || a.id.localeCompare(b.id),
  };
  return [...items].sort(cmp[sort]);
}

export type BrowseResult = {
  items: SeriesIndexItem[];
  total: number;
  page: number;
  pageCount: number;
  /** Results each label would give if toggled on (with every other filter kept). */
  tagCounts: Record<string, number>;
  /** Results per format option (other filters kept). */
  formatCounts: Record<string, number>;
};

export function browseSeries(all: SeriesIndexItem[], p: BrowseParams, now: number, pageSize = PAGE_SIZE): BrowseResult {
  const matched = sortSeries(all.filter((s) => matchesBrowse(s, p, now)), p.sort);
  const pageCount = Math.max(1, Math.ceil(matched.length / pageSize));
  const tagCounts: Record<string, number> = {};
  for (const t of TAG_DEFS) {
    const tags = p.tags.includes(t.slug) ? p.tags : [...p.tags, t.slug];
    tagCounts[t.slug] = all.filter((s) => matchesBrowse(s, { ...p, tags }, now)).length;
  }
  const formatCounts: Record<string, number> = {};
  for (const f of FORMAT_OPTIONS) formatCounts[f.value] = all.filter((s) => matchesBrowse(s, { ...p, format: f.value }, now)).length;
  return {
    items: matched.slice((p.page - 1) * pageSize, p.page * pageSize),
    total: matched.length,
    page: p.page,
    pageCount,
    tagCounts,
    formatCounts,
  };
}

/** Hero picks: most watched among series updated in the last 30 days (falls back to all), with art. */
export function featuredSeries(all: SeriesIndexItem[], now: number, count = 5): SeriesIndexItem[] {
  const withArt = all.filter((s) => s.imageUrl);
  const recent = withArt.filter((s) => now - s.latestAt.getTime() <= 30 * 24 * 60 * 60 * 1000);
  return sortSeries(recent.length >= count ? recent : withArt, "popular").slice(0, count);
}

/** Whole-story watch time: episodes/seasons/standalones add up; a compilation only counts if longer. */
export function storySeconds(videos: Array<{ durationSec: number; videoKind: string }>): number {
  const parts = videos.filter((v) => v.videoKind !== "COMPILATION").reduce((n, v) => n + v.durationSec, 0);
  const longest = videos.reduce((n, v) => Math.max(n, v.durationSec), 0);
  return Math.max(parts, longest);
}

export function seriesFormat(kinds: Iterable<string>): SeriesFormat {
  const set = new Set(kinds);
  return set.size > 0 && [...set].every((k) => k === "STANDALONE") ? "full" : "multi";
}
