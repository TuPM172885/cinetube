// GĐ2 automation for AI series (server-only): AI series guesses for unmatched videos, and
// auto-confirming episodes that safely continue a confirmed run (see auto-confirm.ts).
import Anthropic from "@anthropic-ai/sdk";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { AI_SERIES_GUESS_LIMIT, SERIES_GUESS, SERIES_MATCH, VIDEO_KIND } from "@/lib/constants";
import { guessSeriesWithAI } from "@/lib/ai/series-match";
import type { SeriesCandidate } from "./parse";
import { planAutoConfirm } from "./auto-confirm";

/**
 * Confirm the AUTO episodes that directly continue confirmed ones (all series, or only `seriesIds`).
 * Returns how many were confirmed.
 */
export async function autoConfirmSeries(seriesIds?: string[]): Promise<number> {
  const scope = seriesIds ? { seriesId: { in: seriesIds } } : { seriesId: { not: null } };
  const [candidates, confirmed] = await Promise.all([
    db.movie.findMany({
      where: { ...scope, seriesMatch: SERIES_MATCH.AUTO, seriesGuessBy: SERIES_GUESS.ALIAS, videoKind: VIDEO_KIND.EPISODE },
      select: { id: true, seriesId: true, seriesGuessBy: true, videoKind: true, seasonFrom: true, episodeFrom: true, episodeTo: true },
    }),
    db.movie.findMany({
      where: { ...scope, seriesMatch: SERIES_MATCH.CONFIRMED, videoKind: VIDEO_KIND.EPISODE },
      select: { seriesId: true, seasonFrom: true, episodeFrom: true },
    }),
  ]);
  const ids = planAutoConfirm(candidates, confirmed);
  if (ids.length === 0) return 0;
  const r = await db.movie.updateMany({
    where: { id: { in: ids }, seriesMatch: SERIES_MATCH.AUTO },
    data: { seriesMatch: SERIES_MATCH.CONFIRMED, seriesConfirmedAt: new Date() },
  });
  return r.count;
}

export function isAiGuessConfigured(): boolean {
  return env.ANTHROPIC_API_KEY.trim().length > 0;
}

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  client ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY.trim() });
  return client;
}

/**
 * Ask Claude Haiku for a series for unmatched, unreviewed videos (at most `limit`). Confident answers
 * become AUTO suggestions with seriesGuessBy AI — never auto-confirmed. Returns how many got a guess.
 */
export async function aiGuessUnmatched(
  movieIds: string[],
  candidates: SeriesCandidate[],
  limit = AI_SERIES_GUESS_LIMIT,
  ai: Anthropic | null = isAiGuessConfigured() ? anthropic() : null,
): Promise<number> {
  if (!ai || candidates.length === 0 || movieIds.length === 0) return 0;
  const videos = await db.movie.findMany({
    where: { id: { in: movieIds }, seriesId: null, seriesMatch: null, videoKind: { not: VIDEO_KIND.MOVIE } },
    select: { id: true, title: true, channelTitle: true, description: true },
    take: limit,
  });
  let guessed = 0;
  for (const v of videos) {
    const guess = await guessSeriesWithAI(ai, v, candidates);
    if (!guess || guess.confidence !== "high") continue;
    await db.movie.updateMany({
      where: { id: v.id, seriesMatch: null },
      data: { seriesId: guess.seriesId, seriesMatch: SERIES_MATCH.AUTO, seriesGuessBy: SERIES_GUESS.AI },
    });
    guessed++;
  }
  return guessed;
}
