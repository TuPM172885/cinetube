// Turn a parsed title into the Movie columns of an AI-series video. Pure: no DB access.
import { SERIES_GUESS, SERIES_MATCH, VIDEO_KIND, type NumberingStyle } from "@/lib/constants";
import { matchSeries, parseEpisodeTitle, type SeriesCandidate } from "./parse";

export type EpisodeFields = {
  videoKind: string;
  seasonFrom: number | null;
  seasonTo: number | null;
  episodeFrom: number | null;
  episodeTo: number | null;
  seriesId: string | null;
  /** AUTO when a series was guessed (waits for admin review); null when nothing matched. */
  seriesMatch: string | null;
  /** How the series was guessed: ALIAS (title/alias match) here; AI guesses are written later by series/auto.ts. */
  seriesGuessBy: string | null;
};

/** Episode columns for a video of an AI_SERIES source. A guessed series is never public until an admin confirms it. */
export function deriveEpisodeFields(
  title: string,
  opts: { style?: NumberingStyle | string | null; channelTitle?: string | null; candidates: SeriesCandidate[] },
): EpisodeFields {
  const style = opts.style === "SEASON_PART" ? "SEASON_PART" : "PART_EPISODE";
  const p = parseEpisodeTitle(title, style, opts.channelTitle);
  const seriesId = matchSeries(p.seriesTitleGuess, opts.candidates);
  return {
    videoKind: p.videoKind,
    seasonFrom: p.seasonFrom,
    seasonTo: p.seasonTo,
    episodeFrom: p.episodeFrom,
    episodeTo: p.episodeTo,
    seriesId,
    seriesMatch: seriesId ? SERIES_MATCH.AUTO : null,
    seriesGuessBy: seriesId ? SERIES_GUESS.ALIAS : null,
  };
}

/** Columns that reset a video to an ordinary film (when its source stops being AI_SERIES). */
export const NOT_AN_EPISODE = {
  videoKind: VIDEO_KIND.MOVIE,
  seasonFrom: null,
  seasonTo: null,
  episodeFrom: null,
  episodeTo: null,
  seriesId: null,
  seriesMatch: null,
  seriesGuessBy: null,
} as const;
