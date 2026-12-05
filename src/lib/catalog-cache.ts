// Cached reads of the public catalog (server-only). The uncached queries live in ./catalog and
// ./series/catalog (unit-tested); pages read through these wrappers instead, so a page view normally costs
// no database round trip. (Proxy cannot use "use cache" and keeps its direct slug lookup.)
//
// Every entry carries CATALOG_TAG. Whatever changes what the public site shows (sync, RSS check, health
// check, admin actions) must call expireCatalog() / expireCatalogNow() afterwards. Writers that run outside
// Next.js (the `npm run sync` CLI) cannot, so entries also refresh on their own after CATALOG_REVALIDATE_SEC.
// Per-user data (watchlist, progress, follows) is never cached here.
import { cacheLife, cacheTag, revalidateTag, updateTag } from "next/cache";
import {
  getGenreBySlug,
  getHomeSections,
  getMovieBySlug,
  getRelatedMovies,
  listGenreCovers,
  listGenres,
  listMovies,
  listYears,
  type NormalizedListParams,
} from "@/lib/catalog";
import { getEpisodeContext, getSeriesBySlug, listSeries } from "@/lib/series/catalog";

export const CATALOG_TAG = "catalog";

/** Upper bound on staleness when no invalidation reaches the cache (e.g. CLI sync). */
export const CATALOG_REVALIDATE_SEC = 10 * 60;

/** Call first thing inside every "use cache" function of this module. */
function catalogEntry() {
  cacheLife({ stale: 60, revalidate: CATALOG_REVALIDATE_SEC, expire: 24 * 60 * 60 });
  cacheTag(CATALOG_TAG);
}

/** In a Server Action: drop the cached catalog so the admin sees their change on the next render. */
export function expireCatalogNow() {
  updateTag(CATALOG_TAG);
}

/**
 * In a Route Handler or after(): expire the cached catalog. Never throws (a failed invalidation only means
 * pages stay stale until CATALOG_REVALIDATE_SEC), so jobs can call it unconditionally.
 */
export function expireCatalog() {
  try {
    revalidateTag(CATALOG_TAG, { expire: 0 });
  } catch (e) {
    console.error("[catalog-cache] invalidation failed:", e instanceof Error ? e.message : e);
  }
}

export async function cachedHomeSections() {
  "use cache";
  catalogEntry();
  return getHomeSections();
}

export async function cachedListGenres(nonEmptyOnly = false) {
  "use cache";
  catalogEntry();
  return listGenres({ nonEmptyOnly });
}

export async function cachedGenreCovers() {
  "use cache";
  catalogEntry();
  return listGenreCovers();
}

export async function cachedYears() {
  "use cache";
  catalogEntry();
  return listYears();
}

export async function cachedGenreBySlug(slug: string) {
  "use cache";
  catalogEntry();
  return getGenreBySlug(slug);
}

/** Listing pages. Free-text searches skip the cache: the key space is unbounded and rarely repeats. */
export async function cachedListMovies(params: NormalizedListParams) {
  if (params.q) return listMovies(params);
  return cachedBrowse(params);
}

async function cachedBrowse(params: NormalizedListParams) {
  "use cache";
  catalogEntry();
  return listMovies(params);
}

export async function cachedMovieBySlug(slug: string) {
  "use cache";
  catalogEntry();
  return getMovieBySlug(slug);
}

// Primitive arguments only: they form the cache key, so it must not depend on the rest of the movie.
export async function cachedRelatedMovies(movieId: string, channelId: string, genreIds: string[], limit = 12) {
  "use cache";
  catalogEntry();
  return getRelatedMovies({ id: movieId, channelId, genres: genreIds.map((id) => ({ id })) }, limit);
}

export async function cachedListSeries(opts: { status?: string; page?: number; pageSize?: number } = {}) {
  "use cache";
  catalogEntry();
  return listSeries(opts);
}

export async function cachedSeriesBySlug(slug: string) {
  "use cache";
  catalogEntry();
  return getSeriesBySlug(slug);
}

export async function cachedEpisodeContext(movieId: string, seriesId: string | null) {
  if (!seriesId) return null;
  return cachedEpisodeContextOf(movieId, seriesId);
}

async function cachedEpisodeContextOf(movieId: string, seriesId: string) {
  "use cache";
  catalogEntry();
  return getEpisodeContext({ id: movieId, seriesId });
}
