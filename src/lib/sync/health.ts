// Pure status rules shared by syncSource and checkMoviesHealth (unit-tested, no DB).
import { MOVIE_STATUS, type MovieStatus } from "@/lib/constants";
import { PLAYABILITY_REASONS, type VideoVerdict } from "@/lib/youtube/filter";

export type StoredMovieState = {
  status: string;
  embeddable: boolean;
  blockedRegions: string;
  /** Set by the admin UI when a movie is hidden by hand: sync never changes its status. */
  hiddenByAdmin?: boolean;
};

export function parseBlockedRegions(json: string): string[] {
  try {
    const v = JSON.parse(json) as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").map((x) => x.toUpperCase()) : [];
  } catch {
    return [];
  }
}

/**
 * True when the movie was hidden/removed by the sync itself (video broken), as opposed to an admin hiding it
 * by hand (status HIDDEN while the stored flags say it is playable). Only auto-flagged movies are auto-restored.
 */
export function wasAutoFlagged(movie: StoredMovieState, region: string): boolean {
  if (movie.hiddenByAdmin) return false;
  if (movie.status === MOVIE_STATUS.REMOVED) return true;
  if (movie.status !== MOVIE_STATUS.HIDDEN) return false;
  return !movie.embeddable || parseBlockedRegions(movie.blockedRegions).includes(region.toUpperCase());
}

export type HealthDecision = {
  status: MovieStatus;
  embeddable: boolean;
  blockedRegions: string;
  /** "hidden": was ACTIVE, now hidden/removed. "recovered": auto-flagged before, ACTIVE again. */
  change: "hidden" | "recovered" | null;
};

/**
 * New status + flags for a stored movie given a fresh verdict from YouTube.
 * Catalog-only rejections (too short, live, still processing) never hide an already stored movie.
 */
export function decideHealth(movie: StoredMovieState, verdict: VideoVerdict, region: string): HealthDecision {
  const decision = decideAutomatic(movie, verdict, region);
  // Admin-hidden movies: refresh the playability flags, never the status (no auto-hide, no auto-restore).
  if (movie.hiddenByAdmin) return { ...decision, status: movie.status as MovieStatus, change: null };
  return decision;
}

function decideAutomatic(movie: StoredMovieState, verdict: VideoVerdict, region: string): HealthDecision {
  const current = movie.status as MovieStatus;
  const broken = !verdict.ok && PLAYABILITY_REASONS.has(verdict.reason);

  if (!broken) {
    const fields = verdict.fields;
    const embeddable = fields?.embeddable ?? movie.embeddable;
    const blockedRegions = fields?.blockedRegions ?? movie.blockedRegions;
    if (wasAutoFlagged(movie, region)) {
      return { status: MOVIE_STATUS.ACTIVE, embeddable: true, blockedRegions, change: "recovered" };
    }
    return { status: current, embeddable, blockedRegions, change: null };
  }

  const reason = verdict.reason;
  const blockedRegions = verdict.fields?.blockedRegions ?? movie.blockedRegions;
  const status = reason === "NOT_FOUND" ? MOVIE_STATUS.REMOVED : MOVIE_STATUS.HIDDEN;
  // Private / not embeddable / deleted are all recorded as "not embeddable" so the hide is recognisable
  // as automatic later. Region blocks are recognisable from blockedRegions instead.
  const embeddable = reason === "REGION_BLOCKED" ? (verdict.fields?.embeddable ?? true) : false;
  return {
    status,
    embeddable,
    blockedRegions,
    change: current === MOVIE_STATUS.ACTIVE ? "hidden" : null,
  };
}
