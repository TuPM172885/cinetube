// Which suggested (AUTO) episodes are safe to publish without an admin. Pure: no DB access.
//
// A suggestion is auto-confirmed only when all of these hold:
//  - its series was guessed by title/alias match (never by AI),
//  - it is a single episode (EPISODE kind, one episode number),
//  - an admin has already confirmed at least one episode of that series (the mapping was vetted once),
//  - that episode number is not taken yet in its season,
//  - and it directly continues what is confirmed: the episode before it is confirmed (or was just
//    auto-confirmed in this run), or it is episode 1 of the season after the last confirmed season.
// Anything else (gaps, duplicates, compilations, AI guesses) stays in the review queue.
import { SERIES_GUESS, VIDEO_KIND } from "@/lib/constants";

export type AutoCandidate = {
  id: string;
  seriesId: string | null;
  seriesGuessBy: string | null;
  videoKind: string;
  seasonFrom: number | null;
  episodeFrom: number | null;
  episodeTo: number | null;
};

export type ConfirmedEpisode = { seriesId: string | null; seasonFrom: number | null; episodeFrom: number | null };

const seasonOf = (s: number | null) => s ?? 1;

/** Ids to confirm, in the order they were accepted. */
export function planAutoConfirm(candidates: AutoCandidate[], confirmed: ConfirmedEpisode[]): string[] {
  // seriesId → season → confirmed episode numbers
  const index = new Map<string, Map<number, Set<number>>>();
  const seasonSet = (seriesId: string, season: number) => {
    let seasons = index.get(seriesId);
    if (!seasons) index.set(seriesId, (seasons = new Map()));
    let eps = seasons.get(season);
    if (!eps) seasons.set(season, (eps = new Set()));
    return eps;
  };
  for (const c of confirmed) {
    if (c.seriesId && c.episodeFrom !== null) seasonSet(c.seriesId, seasonOf(c.seasonFrom)).add(c.episodeFrom);
  }

  const eligible = candidates
    .filter(
      (c): c is AutoCandidate & { seriesId: string; episodeFrom: number } =>
        c.seriesId !== null &&
        c.seriesGuessBy === SERIES_GUESS.ALIAS &&
        c.videoKind === VIDEO_KIND.EPISODE &&
        c.episodeFrom !== null &&
        (c.episodeTo === null || c.episodeTo === c.episodeFrom) &&
        index.has(c.seriesId),
    )
    .sort(
      (a, b) =>
        a.seriesId.localeCompare(b.seriesId) ||
        seasonOf(a.seasonFrom) - seasonOf(b.seasonFrom) ||
        a.episodeFrom - b.episodeFrom ||
        a.id.localeCompare(b.id),
    );

  const accepted: string[] = [];
  for (const c of eligible) {
    const seasons = index.get(c.seriesId)!;
    const season = seasonOf(c.seasonFrom);
    const eps = seasons.get(season);
    if (eps?.has(c.episodeFrom)) continue; // duplicate of a confirmed episode: needs a human
    const continues =
      (eps?.has(c.episodeFrom - 1) ?? false) ||
      (c.episodeFrom === 1 && !eps?.size && (seasons.get(season - 1)?.size ?? 0) > 0 && maxSeason(seasons) === season - 1);
    if (!continues) continue;
    seasonSet(c.seriesId, season).add(c.episodeFrom);
    accepted.push(c.id);
  }
  return accepted;
}

function maxSeason(seasons: Map<number, Set<number>>): number {
  let max = -Infinity;
  for (const [s, eps] of seasons) if (eps.size > 0 && s > max) max = s;
  return max;
}
