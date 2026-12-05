// TMDB (themoviedb.org) lookup for posters, overview, genres, rating. Optional: everything no-ops without a key.
// Accepts either a v3 API key or a v4 "API Read Access Token" (JWT, sent as Bearer).

const API_BASE = "https://api.themoviedb.org/3";
export const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type TmdbMatch = {
  tmdbId: number;
  title: string;
  overview: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  releaseYear: number | null;
  rating: number | null;
  genreIds: number[];
  originCountry: string | null;
};

type TmdbSearchResult = {
  id: number;
  title?: string;
  original_title?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  vote_average?: number;
  vote_count?: number;
  genre_ids?: number[];
  origin_country?: string[];
  popularity?: number;
};

/** Strip YouTube-title noise ("Official Trailer", "| Full Movie", "[HD]", "(2006)", "- Blender Open Movie"...). */
export function cleanTitleForSearch(title: string): { query: string; year: number | null } {
  let t = title;
  const yearMatch = /\((19|20)\d{2}\)|\b(19|20)\d{2}\b/.exec(t);
  const year = yearMatch ? Number(yearMatch[0].replace(/\D/g, "")) : null;
  t = t
    .replace(/\[[^\]]*\]|\([^)]*\)/g, " ")
    .replace(/\s[|–—-]\s.*$/u, " ") // everything after " | ", " - " ...
    .replace(/(^|[\s,.:;!/])(full movie|phim (?:lẻ|full|trọn bộ)|official|trailer|4k|hd|uhd|1080p|720p|vietsub|thuyết minh|lồng tiếng)(?=$|[\s,.:;!/])/gi, "$1")
    .replace(/\s+/g, " ")
    .trim();
  return { query: t || title.trim(), year };
}

export function createTmdbClient(apiKey: string, fetchImpl: FetchLike = (i, init) => fetch(i, init)) {
  const key = apiKey.trim();
  const isBearer = key.startsWith("eyJ");

  async function call<T>(path: string, params: Record<string, string | number | undefined>): Promise<T> {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") qs.set(k, String(v));
    if (!isBearer) qs.set("api_key", key);
    const res = await fetchImpl(`${API_BASE}${path}?${qs}`, {
      headers: { Accept: "application/json", ...(isBearer ? { Authorization: `Bearer ${key}` } : {}) },
    });
    if (res.status === 401) throw new Error("TMDB_API_KEY không hợp lệ.");
    if (res.status === 429) throw new Error("TMDB giới hạn tần suất (429) — thử lại sau.");
    if (!res.ok) throw new Error(`Lỗi TMDB ${res.status} khi gọi ${path}.`);
    return (await res.json()) as T;
  }

  return {
    /** Best match for a title (+ optional year), Vietnamese overview when available. Null when nothing plausible. */
    async searchMovie(title: string, year?: number | null): Promise<TmdbMatch | null> {
      const cleaned = cleanTitleForSearch(title);
      const y = year ?? cleaned.year ?? undefined;
      const search = (withYear: boolean) =>
        call<{ results?: TmdbSearchResult[] }>("/search/movie", {
          query: cleaned.query,
          language: "vi-VN",
          include_adult: "false",
          year: withYear ? y : undefined,
        });
      let results = (await search(Boolean(y))).results ?? [];
      if (results.length === 0 && y) results = (await search(false)).results ?? [];
      const best = pickBest(results, cleaned.query, y);
      if (!best) return null;

      let overview = best.overview?.trim() || null;
      if (!overview) {
        // No Vietnamese translation: fall back to English.
        const en = await call<{ overview?: string }>(`/movie/${best.id}`, { language: "en-US" }).catch(() => null);
        overview = en?.overview?.trim() || null;
      }
      return {
        tmdbId: best.id,
        title: best.title ?? best.original_title ?? cleaned.query,
        overview,
        posterUrl: best.poster_path ? `${TMDB_IMAGE_BASE}/w500${best.poster_path}` : null,
        backdropUrl: best.backdrop_path ? `${TMDB_IMAGE_BASE}/w1280${best.backdrop_path}` : null,
        releaseYear: best.release_date ? Number(best.release_date.slice(0, 4)) || null : null,
        rating: best.vote_count && best.vote_count > 0 && best.vote_average ? Math.round(best.vote_average * 10) / 10 : null,
        genreIds: best.genre_ids ?? [],
        originCountry: best.origin_country?.[0] ?? null,
      };
    },
  };
}

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Prefer an exact (normalized) title match, then same year, then the most popular result. */
function pickBest(results: TmdbSearchResult[], query: string, year?: number): TmdbSearchResult | null {
  if (results.length === 0) return null;
  const q = norm(query);
  const titleScore = (r: TmdbSearchResult) => {
    const titles = [r.title, r.original_title].filter(Boolean).map((t) => norm(t!));
    if (titles.includes(q)) return 100;
    return titles.some((t) => t.length > 0 && (t.includes(q) || q.includes(t))) ? 40 : 0;
  };
  const score = (r: TmdbSearchResult) => {
    let s = titleScore(r);
    const ry = r.release_date ? Number(r.release_date.slice(0, 4)) : null;
    if (year && ry === year) s += 50;
    else if (year && ry && Math.abs(ry - year) <= 1) s += 20;
    s += Math.min(r.popularity ?? 0, 30) / 3;
    return s;
  };
  const ranked = [...results].sort((a, b) => score(b) - score(a));
  // Require at least a partial title match so we don't attach a random poster.
  return titleScore(ranked[0]) > 0 ? ranked[0] : null;
}
