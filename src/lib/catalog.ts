// Catalog queries (owner: Agent B). Server-only: talks to the DB.
// Every public listing is restricted to status ACTIVE.
import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { MOVIE_STATUS, PAGE_SIZE, SERIES_MATCH, VIDEO_KIND } from "@/lib/constants";
import { movieCardSelect, type MovieCard } from "@/lib/types";

// ---------------------------------------------------------------------------
// Query-string parsing & query building (pure — unit tested)
// ---------------------------------------------------------------------------

export const SORT_OPTIONS = [
  { value: "new", label: "Mới cập nhật" },
  { value: "popular", label: "Xem nhiều nhất" },
  { value: "rating", label: "Điểm cao nhất" },
  { value: "year", label: "Năm phát hành" },
  { value: "title", label: "Tên A–Z" },
] as const;

export type SortKey = (typeof SORT_OPTIONS)[number]["value"];
export const DEFAULT_SORT: SortKey = "new";

export type ListMoviesParams = {
  q?: string;
  genre?: string;
  year?: number | null;
  sort?: SortKey;
  page?: number;
};

export type NormalizedListParams = {
  q: string;
  genre: string;
  year: number | null;
  sort: SortKey;
  page: number;
};

type RawSearchParams = Record<string, string | string[] | undefined>;

const MAX_QUERY_LENGTH = 100;
const MAX_TERMS = 6;
const MAX_PAGE = 10_000;

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

function isSortKey(v: string): v is SortKey {
  return SORT_OPTIONS.some((o) => o.value === v);
}

/**
 * LIKE metacharacters. Prisma's SQLite `contains` compiles to `LIKE '%term%'` without
 * escaping, so `%`/`_` in user input would act as wildcards (`?q=%` matched everything).
 * They carry no meaning in movie titles, so they are treated as word separators.
 */
const LIKE_SPECIAL_CHARS = /[%_\\]/g;

/**
 * NFC-normalize (macOS input is often NFD), strip LIKE wildcards, collapse whitespace,
 * cap length. A query that is empty after stripping behaves like no query.
 */
export function normalizeQuery(q: string | null | undefined): string {
  return (q ?? "")
    .normalize("NFC")
    .replace(LIKE_SPECIAL_CHARS, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_QUERY_LENGTH)
    .trim();
}

/** Validate/clamp arbitrary input (typed params or raw searchParams). */
export function normalizeListParams(input: ListMoviesParams | RawSearchParams = {}): NormalizedListParams {
  const raw = input as Record<string, unknown>;
  const str = (k: string) => {
    const v = raw[k];
    if (typeof v === "number") return String(v);
    return typeof v === "string" || Array.isArray(v) ? first(v as string | string[]) : "";
  };

  const q = normalizeQuery(str("q"));
  const genre = str("genre").trim().toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 60);

  const yearNum = Number.parseInt(str("year"), 10);
  const year = Number.isInteger(yearNum) && yearNum >= 1880 && yearNum <= 2200 ? yearNum : null;

  const sortRaw = str("sort");
  const sort = isSortKey(sortRaw) ? sortRaw : DEFAULT_SORT;

  const pageNum = Number.parseInt(str("page"), 10);
  const page = Number.isInteger(pageNum) && pageNum >= 1 ? Math.min(pageNum, MAX_PAGE) : 1;

  return { q, genre, year, sort, page };
}

/**
 * Case variants of a search term. SQLite's LIKE (what Prisma `contains` compiles to)
 * is case-insensitive for ASCII only, so "phim hành động" would not match "Phim Hành Động"
 * on the accented letters. Matching the term as typed, lower-cased, Capitalized and
 * UPPER-cased covers how titles are realistically written.
 */
export function caseVariants(term: string): string[] {
  const lower = term.toLocaleLowerCase("vi");
  const capitalized = lower.charAt(0).toLocaleUpperCase("vi") + lower.slice(1);
  const upper = term.toLocaleUpperCase("vi");
  return Array.from(new Set([term, lower, capitalized, upper]));
}

const SEARCH_FIELDS = ["title", "overview", "channelTitle"] as const;

/** Split a query into search terms (each term must match somewhere). */
export function searchTerms(q: string): string[] {
  const normalized = normalizeQuery(q);
  if (!normalized) return [];
  return Array.from(new Set(normalized.split(" ").filter(Boolean))).slice(0, MAX_TERMS);
}

export function buildMovieWhere(params: Pick<NormalizedListParams, "q" | "genre" | "year">): Prisma.MovieWhereInput {
  const and: Prisma.MovieWhereInput[] = [];

  for (const term of searchTerms(params.q)) {
    and.push({
      OR: caseVariants(term).flatMap((variant) =>
        SEARCH_FIELDS.map((field) => ({ [field]: { contains: variant } }) as Prisma.MovieWhereInput),
      ),
    });
  }
  if (params.genre) and.push({ genres: { some: { slug: params.genre } } });
  if (params.year) and.push({ releaseYear: params.year });

  const base = { status: MOVIE_STATUS.ACTIVE, videoKind: VIDEO_KIND.MOVIE };
  return and.length > 0 ? { ...base, AND: and } : base;
}

export function buildMovieOrderBy(sort: SortKey): Prisma.MovieOrderByWithRelationInput[] {
  switch (sort) {
    case "popular":
      return [{ viewCount: "desc" }, { id: "asc" }];
    case "rating":
      return [{ rating: { sort: "desc", nulls: "last" } }, { viewCount: "desc" }, { id: "asc" }];
    case "year":
      return [{ releaseYear: { sort: "desc", nulls: "last" } }, { publishedAt: "desc" }, { id: "asc" }];
    case "title":
      return [{ title: "asc" }, { id: "asc" }];
    case "new":
    default:
      return [{ publishedAt: "desc" }, { id: "asc" }];
  }
}

/** Full findMany args for a listing page (exported for tests). */
export function buildListMoviesQuery(params: NormalizedListParams, pageSize = PAGE_SIZE) {
  return {
    where: buildMovieWhere(params),
    orderBy: buildMovieOrderBy(params.sort),
    skip: (params.page - 1) * pageSize,
    take: pageSize,
    select: movieCardSelect,
  } satisfies Prisma.MovieFindManyArgs;
}

/** Query string for catalog links, dropping defaults/empties. */
export function buildCatalogHref(
  basePath: string,
  params: Partial<NormalizedListParams>,
  overrides: Partial<NormalizedListParams> = {},
): string {
  const merged = { ...params, ...overrides };
  const sp = new URLSearchParams();
  if (merged.q) sp.set("q", merged.q);
  if (merged.genre) sp.set("genre", merged.genre);
  if (merged.year) sp.set("year", String(merged.year));
  if (merged.sort && merged.sort !== DEFAULT_SORT) sp.set("sort", merged.sort);
  if (merged.page && merged.page > 1) sp.set("page", String(merged.page));
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export type MovieListResult = {
  movies: MovieCard[];
  total: number;
  page: number;
  pageCount: number;
  params: NormalizedListParams;
};

export async function listMovies(input: ListMoviesParams | RawSearchParams = {}): Promise<MovieListResult> {
  const params = normalizeListParams(input);
  const query = buildListMoviesQuery(params);
  const [movies, total] = await Promise.all([
    db.movie.findMany(query),
    db.movie.count({ where: query.where }),
  ]);
  return {
    movies,
    total,
    page: params.page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    params,
  };
}

/** Film listings: ACTIVE ordinary films. AI-series videos are listed on /series instead. */
const activeOnly = { status: MOVIE_STATUS.ACTIVE, videoKind: VIDEO_KIND.MOVIE } satisfies Prisma.MovieWhereInput;

/**
 * What /movies/<slug> may play: ACTIVE films, plus AI-series videos an admin confirmed in a visible series.
 * Unreviewed AI-series videos stay private.
 */
export const watchableOnly = {
  status: MOVIE_STATUS.ACTIVE,
  OR: [{ videoKind: VIDEO_KIND.MOVIE }, { seriesMatch: SERIES_MATCH.CONFIRMED, series: { hiddenByAdmin: false } }],
} satisfies Prisma.MovieWhereInput;

/** Extra fields for the home hero banner. */
const featuredSelect = {
  ...movieCardSelect,
  backdropUrl: true,
  overview: true,
  aiSummary: true,
  description: true,
  viewCount: true,
  genres: { select: { slug: true, name: true } },
} satisfies Prisma.MovieSelect;

export type FeaturedMovie = Prisma.MovieGetPayload<{ select: typeof featuredSelect }>;

export type HomeSections = {
  totalMovies: number;
  /** First hero slide (kept for callers that need one movie). */
  featured: FeaturedMovie | null;
  /** Hero carousel slides, best first. */
  featuredList: FeaturedMovie[];
  latest: MovieCard[];
  popular: MovieCard[];
  byGenre: Array<{ genre: { slug: string; name: string }; movies: MovieCard[] }>;
};

const ROW_SIZE = 18;
const HOME_GENRE_ROWS = 4;

export async function getHomeSections(): Promise<HomeSections> {
  // Two round trips in all: everything that does not depend on another query runs together, then the genre rows.
  // On an empty catalog the queries just return nothing, so the count does not need to gate them.
  const [totalMovies, featuredList, latest, popular, genres] = await Promise.all([
    db.movie.count({ where: activeOnly }),
    getFeaturedMovies(HERO_SLIDES),
    db.movie.findMany({ where: activeOnly, orderBy: buildMovieOrderBy("new"), take: ROW_SIZE, select: movieCardSelect }),
    db.movie.findMany({ where: activeOnly, orderBy: buildMovieOrderBy("popular"), take: ROW_SIZE, select: movieCardSelect }),
    listGenres({ nonEmptyOnly: true }),
  ]);
  if (totalMovies === 0) {
    return { totalMovies, featured: null, featuredList: [], latest: [], popular: [], byGenre: [] };
  }
  const featured = featuredList[0] ?? null;

  const topGenres = [...genres].sort((a, b) => b.movieCount - a.movieCount).slice(0, HOME_GENRE_ROWS);
  const byGenre = await Promise.all(
    topGenres.map(async (genre) => ({
      genre: { slug: genre.slug, name: genre.name },
      movies: await db.movie.findMany({
        where: { ...activeOnly, genres: { some: { id: genre.id } } },
        orderBy: buildMovieOrderBy("popular"),
        take: ROW_SIZE,
        select: movieCardSelect,
      }),
    })),
  );

  return { totalMovies, featured, featuredList, latest, popular, byGenre: byGenre.filter((r) => r.movies.length > 0) };
}

const HERO_SLIDES = 5;

/** Query for hero candidates: most viewed ACTIVE movies that have a wide backdrop. */
export function buildFeaturedQuery(n: number, withBackdrop: boolean) {
  return {
    where: withBackdrop ? { ...activeOnly, backdropUrl: { not: null } } : activeOnly,
    orderBy: [{ viewCount: "desc" }, { id: "asc" }] satisfies Prisma.MovieOrderByWithRelationInput[],
    take: Math.max(1, Math.min(10, Math.floor(n) || 1)),
    select: featuredSelect,
  };
}

/** Up to `n` hero movies: backdrop ones first, topped up with the most viewed others. */
export async function getFeaturedMovies(n = HERO_SLIDES): Promise<FeaturedMovie[]> {
  // Both candidate lists in parallel (one round trip); the top-up list only matters when backdrops run short.
  const [withBackdrop, mostViewed] = await Promise.all([
    db.movie.findMany(buildFeaturedQuery(n, true)),
    db.movie.findMany(buildFeaturedQuery(n, false)),
  ]);
  const seen = new Set(withBackdrop.map((m) => m.id));
  const rest = mostViewed.filter((m) => !seen.has(m.id));
  return [...withBackdrop, ...rest].slice(0, Math.max(withBackdrop.length, n));
}

const movieDetailInclude = {
  genres: { select: { id: true, slug: true, name: true }, orderBy: { name: "asc" } },
} satisfies Prisma.MovieInclude;

export type MovieDetail = Prisma.MovieGetPayload<{ include: typeof movieDetailInclude }>;

/** An ACTIVE movie by slug, or null. Memoized per request (shared by metadata + page). */
export const getMovieBySlug = cache(async (slug: string): Promise<MovieDetail | null> => {
  if (!slug || slug.length > 200) return null;
  return db.movie.findFirst({
    where: { slug, ...watchableOnly },
    include: movieDetailInclude,
  });
});

/** Movies sharing a genre (most viewed first), topped up with same-channel then popular titles. */
export async function getRelatedMovies(
  movie: { id: string; channelId: string; genres: Array<{ id: string }> },
  limit = 12,
): Promise<MovieCard[]> {
  const results: MovieCard[] = [];
  const seen = new Set<string>([movie.id]);
  const take = (rows: MovieCard[]) => {
    for (const r of rows) {
      if (results.length >= limit) break;
      if (!seen.has(r.id)) {
        seen.add(r.id);
        results.push(r);
      }
    }
  };

  const genreIds = movie.genres.map((g) => g.id);
  if (genreIds.length > 0) {
    take(
      await db.movie.findMany({
        where: { ...activeOnly, id: { not: movie.id }, genres: { some: { id: { in: genreIds } } } },
        orderBy: buildMovieOrderBy("popular"),
        take: limit,
        select: movieCardSelect,
      }),
    );
  }
  if (results.length < limit) {
    take(
      await db.movie.findMany({
        where: { ...activeOnly, id: { notIn: [...seen] }, channelId: movie.channelId },
        orderBy: buildMovieOrderBy("popular"),
        take: limit,
        select: movieCardSelect,
      }),
    );
  }
  if (results.length < limit) {
    take(
      await db.movie.findMany({
        where: { ...activeOnly, id: { notIn: [...seen] } },
        orderBy: buildMovieOrderBy("popular"),
        take: limit,
        select: movieCardSelect,
      }),
    );
  }
  return results;
}

export type GenreSummary = { id: string; slug: string; name: string; movieCount: number };

/** All genres with their ACTIVE movie counts, sorted by name (Vietnamese collation). */
/** genre slug → wide image of its most viewed ACTIVE movie (for genre tiles/banners). */
export async function listGenreCovers(): Promise<Record<string, string>> {
  const rows = await db.genre.findMany({
    select: {
      slug: true,
      movies: {
        where: activeOnly,
        orderBy: [{ viewCount: "desc" }, { id: "asc" }],
        take: 1,
        select: { backdropUrl: true, thumbnailUrl: true },
      },
    },
  });
  const covers: Record<string, string> = {};
  for (const g of rows) {
    const m = g.movies[0];
    if (m) covers[g.slug] = m.backdropUrl || m.thumbnailUrl;
  }
  return covers;
}

export async function listGenres(opts: { nonEmptyOnly?: boolean } = {}): Promise<GenreSummary[]> {
  const rows = await db.genre.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      _count: { select: { movies: { where: activeOnly } } },
    },
  });
  return rows
    .map((g) => ({ id: g.id, slug: g.slug, name: g.name, movieCount: g._count.movies }))
    .filter((g) => !opts.nonEmptyOnly || g.movieCount > 0)
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));
}

export const getGenreBySlug = cache(async (slug: string) => {
  if (!slug || slug.length > 100) return null;
  return db.genre.findUnique({ where: { slug }, select: { id: true, slug: true, name: true } });
});

// ---------------------------------------------------------------------------
// Existence checks for Proxy (real HTTP 404s)
// ---------------------------------------------------------------------------
// With cacheComponents the response starts (status 200) with the prerendered shell
// before the page runs, so `notFound()` inside /movies/[slug] or /genres/[slug] can
// only render the not-found UI + noindex, not change the status. Next's docs
// (file-conventions/loading.md "Status codes") recommend checking the slug in Proxy.
// The pages still call notFound() as a fallback.

export type CatalogDetailPath = { kind: "movie" | "genre" | "series"; slug: string };

const DETAIL_PATH = /^\/(movies|genres|series)\/([^/]+)\/?$/;

/** `/movies/<slug>` or `/genres/<slug>` → its kind and decoded slug; anything else → null. */
export function parseCatalogDetailPath(pathname: string): CatalogDetailPath | null {
  const m = DETAIL_PATH.exec(pathname);
  if (!m) return null;
  let slug: string;
  try {
    slug = decodeURIComponent(m[2]);
  } catch {
    slug = ""; // malformed escape: cannot match any slug
  }
  return { kind: m[1] === "movies" ? "movie" : m[1] === "series" ? "series" : "genre", slug };
}

/**
 * For Proxy: `false` when the path is a movie/genre detail page whose slug does not
 * exist (movies must also be ACTIVE); `true` otherwise (including non-detail paths).
 * One indexed lookup by unique slug, selecting only the id.
 */
export async function catalogDetailExists(pathname: string): Promise<boolean> {
  const target = parseCatalogDetailPath(pathname);
  if (!target) return true;
  const { kind, slug } = target;
  if (!slug || slug.length > 200) return false;
  if (kind === "movie") {
    return (await db.movie.findFirst({ where: { slug, ...watchableOnly }, select: { id: true } })) !== null;
  }
  if (kind === "series") {
    return (await db.series.findFirst({ where: { slug, hiddenByAdmin: false }, select: { id: true } })) !== null;
  }
  return (await db.genre.findUnique({ where: { slug }, select: { id: true } })) !== null;
}

/** Distinct release years among ACTIVE movies (newest first), for the year filter. */
export async function listYears(): Promise<number[]> {
  const rows = await db.movie.groupBy({
    by: ["releaseYear"],
    where: { ...activeOnly, releaseYear: { not: null } },
    orderBy: { releaseYear: "desc" },
  });
  return rows.map((r) => r.releaseYear).filter((y): y is number => typeof y === "number");
}
