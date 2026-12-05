// Following a series (server-only): "Bộ bạn đang theo dõi" and the "N tập mới" badge.
// An episode is new for a follower when it became public (seriesConfirmedAt) after their last visit.
import { db } from "@/lib/db";
import { listSeries, publicEpisodeWhere, type SeriesCard } from "./catalog";
import { countNewEpisodes } from "./follow-count";

export type FollowedSeriesCard = SeriesCard & { newCount: number };

export async function isFollowing(userId: string, seriesId: string): Promise<boolean> {
  const row = await db.seriesFollow.findUnique({ where: { userId_seriesId: { userId, seriesId } }, select: { userId: true } });
  return row !== null;
}

/** Record a visit to the series page: its episodes stop counting as new. No-op when not following. */
export async function markSeriesSeen(userId: string, seriesId: string): Promise<void> {
  await db.seriesFollow.updateMany({ where: { userId, seriesId }, data: { lastSeenAt: new Date() } });
}

/** Followed series that have public episodes; series with new episodes first, then most recently updated. */
export async function listFollowedSeries(userId: string, limit = 20): Promise<FollowedSeriesCard[]> {
  const follows = await db.seriesFollow.findMany({ where: { userId }, select: { seriesId: true, lastSeenAt: true } });
  if (follows.length === 0) return [];
  const ids = follows.map((f) => f.seriesId);
  const oldestSeen = new Date(Math.min(...follows.map((f) => f.lastSeenAt.getTime())));

  const [{ series }, fresh] = await Promise.all([
    listSeries({ ids, pageSize: limit }),
    db.movie.findMany({
      where: { ...publicEpisodeWhere, seriesId: { in: ids }, seriesConfirmedAt: { gt: oldestSeen } },
      select: { seriesId: true, seriesConfirmedAt: true },
    }),
  ]);
  const counts = countNewEpisodes(follows, fresh);
  return series
    .map((s) => ({ ...s, newCount: counts.get(s.id) ?? 0 }))
    .sort((a, b) => Number(b.newCount > 0) - Number(a.newCount > 0));
}
