// Pure helper for the "N tập mới" badge.

/** seriesId → how many episodes became public after the follower last opened that series. */
export function countNewEpisodes(
  follows: { seriesId: string; lastSeenAt: Date }[],
  episodes: { seriesId: string | null; seriesConfirmedAt: Date | null }[],
): Map<string, number> {
  const seen = new Map(follows.map((f) => [f.seriesId, f.lastSeenAt.getTime()]));
  const counts = new Map<string, number>();
  for (const e of episodes) {
    if (!e.seriesId || !e.seriesConfirmedAt) continue;
    const last = seen.get(e.seriesId);
    if (last === undefined || e.seriesConfirmedAt.getTime() <= last) continue;
    counts.set(e.seriesId, (counts.get(e.seriesId) ?? 0) + 1);
  }
  return counts;
}
