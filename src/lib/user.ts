// Personalization data access (owner: Agent C). Server-only.
import { db } from "@/lib/db";
import { MOVIE_STATUS } from "@/lib/constants";
import { movieCardSelect, type MovieCard, type MovieCardWithProgress } from "@/lib/types";
import { isFinished, resumePosition } from "@/lib/auth/validation";

/** Movies the user started but hasn't finished, most recent first. */
export async function getContinueWatching(userId: string, limit = 12): Promise<MovieCardWithProgress[]> {
  const rows = await db.watchProgress.findMany({
    where: { userId, positionSec: { gt: 0 }, movie: { status: MOVIE_STATUS.ACTIVE } },
    orderBy: { updatedAt: "desc" },
    take: limit * 3,
    select: { positionSec: true, durationSec: true, movie: { select: movieCardSelect } },
  });
  return rows
    .filter((r) => !isFinished(r.positionSec, r.durationSec))
    .slice(0, limit)
    .map((r) => ({ ...r.movie, positionSec: r.positionSec, progressDurationSec: r.durationSec }));
}

export async function getWatchlist(userId: string): Promise<MovieCard[]> {
  const rows = await db.watchlistItem.findMany({
    where: { userId, movie: { status: MOVIE_STATUS.ACTIVE } },
    orderBy: { createdAt: "desc" },
    select: { movie: { select: movieCardSelect } },
  });
  return rows.map((r) => r.movie);
}

export async function isInWatchlist(userId: string, movieId: string): Promise<boolean> {
  const item = await db.watchlistItem.findUnique({
    where: { userId_movieId: { userId, movieId } },
    select: { movieId: true },
  });
  return item !== null;
}

/** Saved resume position in seconds (0 if none or if the movie was finished). */
export async function getResumePosition(userId: string, movieId: string): Promise<number> {
  const p = await db.watchProgress.findUnique({
    where: { userId_movieId: { userId, movieId } },
    select: { positionSec: true, durationSec: true },
  });
  return p ? resumePosition(p.positionSec, p.durationSec) : 0;
}

export type HistoryEntry = MovieCardWithProgress & { watchedAt: Date; finished: boolean };

/** Full watch history (including finished movies), most recent first. */
export async function getWatchHistory(userId: string, limit = 100): Promise<HistoryEntry[]> {
  const rows = await db.watchProgress.findMany({
    where: { userId, movie: { status: MOVIE_STATUS.ACTIVE } },
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: { positionSec: true, durationSec: true, updatedAt: true, movie: { select: movieCardSelect } },
  });
  return rows.map((r) => ({
    ...r.movie,
    positionSec: r.positionSec,
    progressDurationSec: r.durationSec,
    watchedAt: r.updatedAt,
    finished: isFinished(r.positionSec, r.durationSec),
  }));
}

/** Remove one movie from the user's history. */
export async function removeFromHistory(userId: string, movieId: string): Promise<void> {
  await db.watchProgress.deleteMany({ where: { userId, movieId } });
}

export type ProgressState = { ratio: number; finished: boolean };

/** The user's progress on a set of videos (e.g. a series' episodes), keyed by movie id. */
export async function getProgressMap(userId: string, movieIds: string[]): Promise<Record<string, ProgressState>> {
  if (movieIds.length === 0) return {};
  const rows = await db.watchProgress.findMany({
    where: { userId, movieId: { in: movieIds } },
    select: { movieId: true, positionSec: true, durationSec: true },
  });
  return Object.fromEntries(
    rows.map((r) => [
      r.movieId,
      {
        finished: isFinished(r.positionSec, r.durationSec),
        ratio: r.durationSec > 0 ? Math.min(1, r.positionSec / r.durationSec) : 0,
      },
    ]),
  );
}
