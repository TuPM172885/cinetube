// Read season/episode numbering out of AI-series video titles, and match a title to a known series.
// Pure functions (no DB): safe in tests, scripts and server code.
//
// Channels write numbering in many ways, e.g.
//   "PHẦN 2 - TẬP 8 | BẢN ĐẸP | Đế Thể Bất Bại - …"      (Thảo Lác)
//   "(Mùa 5 - Phần 7) Thiên Đạo Sụp Đổ - …"               (Giấc Mộng Tu Tiên)
//   "P1-4 | 11,5 GIỜ THỎA MÃN | …", "SS 1-4 | …", "【Mùa 1–3】…", "01-83 | …"
//   "Phần 37: …", "Phần 3, …", "Mùa 2 - Tập 6 Vùng Dịch 704 | Phim Ngắn AIGC"
//   "Reborn to Build an Apocalypse Base Part 3 Episodes 16-21 | Zombie Movie | Zoo AI Movies"
import { NUMBERING_STYLE, VIDEO_KIND, type NumberingStyle, type VideoKind } from "@/lib/constants";
import { slugify } from "@/lib/slug";

export type ParsedEpisodeTitle = {
  videoKind: Exclude<VideoKind, "MOVIE">;
  seasonFrom: number | null;
  seasonTo: number | null;
  episodeFrom: number | null;
  episodeTo: number | null;
  /** "PHẦN CUỐI" / "FULL BỘ CÓ KẾT": the series ends with this video. */
  isFinal: boolean;
  /** The series title as written in this video (subtitle included), or "" when none was found. */
  seriesTitleGuess: string;
};

/**
 * Lower-case and strip Vietnamese diacritics while keeping every character at the same index,
 * so spans found in the folded text can be cut out of the original text.
 */
export function foldKeepLength(s: string): string {
  let out = "";
  for (const ch of s.split("")) {
    const base = ch.normalize("NFD").charAt(0);
    out += (ch === "đ" || ch === "Đ" ? "d" : base || ch).toLowerCase().charAt(0) || ch;
  }
  return out;
}

const NUM = "(\\d{1,4})";
const SEP = "\\s*[-:,.]?\\s*";
const RANGE = `${NUM}\\s*-\\s*${NUM}`;
const SEASON_WORD = "(phan|mua|season|part|ss|p)";
const EPISODE_WORD = "(tap|phan|ep|episodes?)";

type Numbering = {
  season?: [number, number];
  episode?: [number, number];
  /** "Phần N" alone, whose meaning depends on the channel's numbering style. */
  part?: number;
  final?: boolean;
  full?: boolean;
};

type Rule = { re: RegExp; apply: (m: RegExpExecArray, n: Numbering) => void };

const int = (s: string | undefined) => (s === undefined ? NaN : Number.parseInt(s, 10));

// Order matters: the most specific patterns run first, and each match is blanked out before the next rule.
const RULES: Rule[] = [
  // "Phần 5 - Tập 7", "Mùa 5 - Phần 4 - 5", "Part 3 Episodes 16-21", "phần 3 Tập 1-8"
  {
    re: new RegExp(`\\b${SEASON_WORD}\\s*${NUM}${SEP}${EPISODE_WORD}\\s*${NUM}(?:\\s*-\\s*${NUM})?\\b`, "g"),
    apply: (m, n) => {
      if (m[1] === m[3]) return; // "phần 1 phần 2" is not season+episode
      const s = int(m[2]);
      const a = int(m[4]);
      n.season ??= [s, s];
      n.episode ??= [a, Number.isNaN(int(m[5])) ? a : int(m[5])];
    },
  },
  // "P1-4", "SS 1-4", "Phần 1-10", "Mùa 1-3"
  {
    re: new RegExp(`\\b${SEASON_WORD}\\s*${RANGE}\\b`, "g"),
    apply: (m, n) => {
      n.season ??= [int(m[2]), int(m[3])];
    },
  },
  // "Tập 447", "TẬP 1-133", "Episodes 311-314"
  {
    re: new RegExp(`\\b(tap|ep|episodes?)\\s*${NUM}(?:\\s*-\\s*${NUM})?\\b`, "g"),
    apply: (m, n) => {
      const a = int(m[2]);
      n.episode ??= [a, Number.isNaN(int(m[3])) ? a : int(m[3])];
    },
  },
  // "[Full 1-314 | …]"
  {
    re: new RegExp(`\\bfull\\s+${RANGE}\\b`, "g"),
    apply: (m, n) => {
      n.episode ??= [int(m[1]), int(m[2])];
    },
  },
  // "Mùa 4", "SS3", "Season 2"
  {
    re: new RegExp(`\\b(mua|season|ss)\\s*${NUM}\\b`, "g"),
    apply: (m, n) => {
      const s = int(m[2]);
      n.season ??= [s, s];
    },
  },
  // "Phần 11", "P3", "Part 2"
  {
    re: new RegExp(`\\b(phan|part|p)\\s*${NUM}\\b`, "g"),
    apply: (m, n) => {
      n.part ??= int(m[2]);
    },
  },
  { re: /\bphan cuoi\b/g, apply: (_m, n) => void (n.final = true) },
  { re: /\bfull bo(?: co ket)?\b/g, apply: (_m, n) => void (n.full = n.final = true) },
];

/** Labels that are not part of a series title. Matched on folded text. */
const TAG_PATTERNS: RegExp[] = [
  /\btong\s+\d+(?:[.,]\d+)?\s*gio\s+xem\b/g, // "TỔNG 40 GIỜ XEM"
  /\b\d+(?:[.,]\d+)?\s*(?:gio|h)(?:\s*\d+)?\b/g, // "11,5 GIỜ", "24 GIỜ 20", "4H", "8.1 GIỜ"
  /\bthoa man\b/g,
  /\bban (?:dep|chuan)\b/g,
  /\bfull ?hd\b/g,
  /\b2k\b/g,
  /\bit buff\b/g,
  /\bful+\b/g,
  /\bco ket\b/g,
  /\bvietsub\b/g,
  /\bmanhua thuyet minh\b/g,
  /\breview truyen tranh\b/g,
  /\btruyen tranh dong(?: thuyet minh)?\b/g,
  /\bmotion comic\b/g,
  /\bthuyet minh\b(?=\s*$)/g,
];

function blank(s: string, start: number, end: number): string {
  return s.slice(0, start) + " ".repeat(end - start) + s.slice(end);
}

/** Split into "|" segments, also treating 【…】 and a leading "(…)" as their own segments. */
function segments(title: string): string[] {
  let t = title.replace(/[–—]/g, "-").replace(/【/g, " | ").replace(/】/g, " | ");
  t = t.replace(/^\s*[([]([^)\]]{1,60})[)\]]/, "$1 | ");
  return t.split("|").map((s) => s.trim()).filter(Boolean);
}

/** "Phim Ngắn AIGC" (or "Cậu Vàng Tu Tiên" inside a longer label) is the channel's own name, not a title. */
function isChannelLabel(segmentSlug: string, channelKey: string): boolean {
  if (segmentSlug === channelKey) return true;
  // Substring matches only for reasonably long names: a channel called "C" must not swallow every title.
  return channelKey.length >= 6 && segmentSlug.includes(channelKey) && segmentSlug.length <= channelKey.length + 12;
}

/** Letters left in a segment once numbering and labels are removed (used to pick the title segment). */
function letterCount(s: string): number {
  return (s.match(/\p{L}/gu) ?? []).length;
}

function cleanTitle(s: string): string {
  return s
    .replace(/\s+/g, " ")
    .replace(/^[\s\-:,.!+*]+|[\s\-:,+*]+$/g, "")
    .replace(/\s+(?:tập|phần|mùa)$/iu, "")
    .trim();
}

/**
 * Parse one video title. `style` says how a bare "Phần N" is read (see NUMBERING_STYLE);
 * `channelTitle` is stripped when the channel appends its own name ("… | Phim Ngắn AIGC").
 */
export function parseEpisodeTitle(
  title: string,
  style: NumberingStyle | null | undefined = NUMBERING_STYLE.PART_EPISODE,
  channelTitle?: string | null,
): ParsedEpisodeTitle {
  const n: Numbering = {};
  const channelKey = channelTitle ? slugify(channelTitle) : "";
  const leftovers: string[] = [];

  for (const seg of segments(title)) {
    let orig = seg;
    let folded = foldKeepLength(orig);
    // A segment that is just "01-83" is an episode range (Sư Phò Hoạt Hình).
    const bare = /^\s*(\d{1,4})\s*-\s*(\d{1,4})\s*$/.exec(folded);
    if (bare) {
      n.episode ??= [int(bare[1]), int(bare[2])];
      continue;
    }
    for (const rule of RULES) {
      rule.re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = rule.re.exec(folded))) {
        rule.apply(m, n);
        orig = blank(orig, m.index, m.index + m[0].length);
        folded = blank(folded, m.index, m.index + m[0].length);
      }
    }
    for (const re of TAG_PATTERNS) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(folded))) {
        orig = blank(orig, m.index, m.index + m[0].length);
        folded = blank(folded, m.index, m.index + m[0].length);
      }
    }
    const cleaned = cleanTitle(orig);
    if (!cleaned) continue;
    if (channelKey && isChannelLabel(slugify(cleaned), channelKey)) continue;
    leftovers.push(cleaned);
  }

  // "Phần 3: Một Giây…" / "P1, Thiếu Niên…": the numbering was a prefix of the title segment.
  const seriesTitleGuess = leftovers.reduce((best, s) => (letterCount(s) > letterCount(best) ? s : best), "");

  // A bare "Phần N": a whole part (season) for PART_EPISODE channels, an episode for SEASON_PART ones.
  if (n.part !== undefined) {
    if (style === NUMBERING_STYLE.SEASON_PART && !n.episode) n.episode = [n.part, n.part];
    else n.season ??= [n.part, n.part];
  }

  const [seasonFrom, seasonTo] = n.season ?? [null, null];
  const [episodeFrom, episodeTo] = n.episode ?? [null, null];
  let videoKind: ParsedEpisodeTitle["videoKind"];
  if (episodeFrom !== null) videoKind = episodeTo !== episodeFrom ? VIDEO_KIND.COMPILATION : VIDEO_KIND.EPISODE;
  else if (seasonFrom !== null) videoKind = seasonTo !== seasonFrom ? VIDEO_KIND.COMPILATION : VIDEO_KIND.SEASON;
  else if (n.full) videoKind = VIDEO_KIND.COMPILATION;
  else if (n.final) videoKind = VIDEO_KIND.SEASON;
  else videoKind = VIDEO_KIND.STANDALONE;

  return {
    videoKind,
    seasonFrom,
    seasonTo,
    episodeFrom,
    episodeTo,
    isFinal: Boolean(n.final),
    seriesTitleGuess,
  };
}

// ---------------------------------------------------------------------------
// Matching a title to a series

/** Slug of a whole title, and of its main name (before the first " - " or ":"). */
export function seriesKeys(title: string): { full: string; head: string } {
  const head = title.split(/\s+-\s+|:\s|,\s/)[0] ?? title;
  return { full: slugify(title, 200), head: slugify(head, 200) };
}

export type SeriesCandidate = { id: string; title: string; aliases: string[] };

/** Parse a Series.aliases JSON column; bad data → []. */
export function parseAliases(json: string | null | undefined): string[] {
  try {
    const v: unknown = JSON.parse(json ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : [];
  } catch {
    return [];
  }
}

/**
 * The single series a title belongs to, or null when none or several match.
 * A full-title match wins; otherwise the main name (before " - ") must match exactly one series.
 * Main names are shared by different stories ("Chàng Rể Bị Hủy Hôn - …"), so such matches stay AUTO for review.
 */
export function matchSeries(guess: string, candidates: SeriesCandidate[]): string | null {
  if (!guess.trim()) return null;
  const g = seriesKeys(guess);
  if (!g.head) return null;
  const keysOf = (c: SeriesCandidate) => [c.title, ...c.aliases].map(seriesKeys);

  const full = candidates.filter((c) => keysOf(c).some((k) => k.full === g.full));
  if (full.length === 1) return full[0].id;
  if (full.length > 1) return null;

  const head = candidates.filter((c) => keysOf(c).some((k) => k.head === g.head));
  return head.length === 1 ? head[0].id : null;
}
