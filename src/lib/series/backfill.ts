// Re-derive episode numbering / series guesses for stored videos (server-only: uses the DB).
// Never touches videos an admin already confirmed or rejected.
import { db } from "@/lib/db";
import { SERIES_GUESS, SERIES_MATCH, SOURCE_KIND } from "@/lib/constants";
import { seriesCandidates } from "@/lib/sync";
import { deriveEpisodeFields } from "./assign";

const UNREVIEWED = { OR: [{ seriesMatch: null }, { seriesMatch: SERIES_MATCH.AUTO }] };

/**
 * Re-parse the unreviewed videos of AI_SERIES sources (one source, or all of them).
 * Run after a series is created/renamed (new aliases) or a source's numbering style changes.
 * Returns how many rows changed.
 */
export async function reparseUnreviewed(sourceId?: string): Promise<number> {
  const sources = await db.source.findMany({
    where: { kind: SOURCE_KIND.AI_SERIES, ...(sourceId ? { id: sourceId } : {}) },
    select: { id: true, numberingStyle: true },
  });
  if (sources.length === 0) return 0;
  const candidates = await seriesCandidates();
  let changed = 0;

  for (const source of sources) {
    const videos = await db.movie.findMany({
      where: { sourceId: source.id, ...UNREVIEWED },
      select: {
        id: true,
        title: true,
        channelTitle: true,
        videoKind: true,
        seasonFrom: true,
        seasonTo: true,
        episodeFrom: true,
        episodeTo: true,
        seriesId: true,
        seriesMatch: true,
        seriesGuessBy: true,
      },
    });
    for (const v of videos) {
      let next = deriveEpisodeFields(v.title, { style: source.numberingStyle, channelTitle: v.channelTitle, candidates });
      // Keep an AI guess unless the alias match now finds a series itself.
      if (!next.seriesId && v.seriesGuessBy === SERIES_GUESS.AI && v.seriesId) {
        next = { ...next, seriesId: v.seriesId, seriesMatch: v.seriesMatch, seriesGuessBy: v.seriesGuessBy };
      }
      const same = (Object.keys(next) as (keyof typeof next)[]).every((k) => next[k] === v[k]);
      if (same) continue;
      await db.movie.update({ where: { id: v.id }, data: next });
      changed++;
    }
  }
  return changed;
}
