import type { Prisma } from "@prisma/client";

/** Fields every movie card/grid needs. Use with `db.movie.findMany({ select: movieCardSelect })`. */
export const movieCardSelect = {
  id: true,
  slug: true,
  title: true,
  thumbnailUrl: true,
  posterUrl: true,
  durationSec: true,
  releaseYear: true,
  channelTitle: true,
  rating: true,
  publishedAt: true,
} satisfies Prisma.MovieSelect;

export type MovieCard = Prisma.MovieGetPayload<{ select: typeof movieCardSelect }>;

/** MovieCard plus the viewer's progress, for "continue watching" rows. */
export type MovieCardWithProgress = MovieCard & { positionSec: number; progressDurationSec: number };

export type SessionUser = { id: string; email: string; name: string; role: string };

export type SyncResult = {
  sourceId: string | null;
  added: number;
  updated: number;
  hidden: number;
  skipped: number;
  /** Videos left for the next run because this one hit its time budget (0 / absent = complete). */
  remaining?: number;
  error?: string;
};
