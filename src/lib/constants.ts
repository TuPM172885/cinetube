export const SOURCE_TYPE = { CHANNEL: "CHANNEL", PLAYLIST: "PLAYLIST" } as const;
export type SourceType = (typeof SOURCE_TYPE)[keyof typeof SOURCE_TYPE];

export const MOVIE_STATUS = { ACTIVE: "ACTIVE", HIDDEN: "HIDDEN", REMOVED: "REMOVED" } as const;
export type MovieStatus = (typeof MOVIE_STATUS)[keyof typeof MOVIE_STATUS];

export const ROLE = { USER: "USER", ADMIN: "ADMIN" } as const;
export type Role = (typeof ROLE)[keyof typeof ROLE];

export const SYNC_KIND = { SOURCE: "SOURCE", HEALTH_CHECK: "HEALTH_CHECK", ENRICH: "ENRICH", RSS: "RSS" } as const;
export type SyncKind = (typeof SYNC_KIND)[keyof typeof SYNC_KIND];

export const SESSION_COOKIE = "ct_session";
export const SESSION_TTL_DAYS = 30;

export const PAGE_SIZE = 24;

// Phase 3 — multi-episode AI series.
export const SOURCE_KIND = { MOVIE: "MOVIE", AI_SERIES: "AI_SERIES" } as const;
export type SourceKind = (typeof SOURCE_KIND)[keyof typeof SOURCE_KIND];

export const VIDEO_KIND = {
  MOVIE: "MOVIE",
  EPISODE: "EPISODE",
  SEASON: "SEASON",
  COMPILATION: "COMPILATION",
  STANDALONE: "STANDALONE",
} as const;
export type VideoKind = (typeof VIDEO_KIND)[keyof typeof VIDEO_KIND];

export const SERIES_STATUS = { ONGOING: "ONGOING", COMPLETED: "COMPLETED" } as const;
export type SeriesStatus = (typeof SERIES_STATUS)[keyof typeof SERIES_STATUS];

export const SERIES_MATCH = { AUTO: "AUTO", CONFIRMED: "CONFIRMED", REJECTED: "REJECTED" } as const;
export type SeriesMatch = (typeof SERIES_MATCH)[keyof typeof SERIES_MATCH];

/** How a video's series was guessed (Movie.seriesGuessBy). Only ALIAS guesses may be auto-confirmed. */
export const SERIES_GUESS = { ALIAS: "ALIAS", AI: "AI" } as const;
export type SeriesGuess = (typeof SERIES_GUESS)[keyof typeof SERIES_GUESS];

/** At most this many unmatched new videos per sync are sent to Claude Haiku for a series guess. */
export const AI_SERIES_GUESS_LIMIT = 20;

/**
 * How a channel's "Phần / Mùa / Tập" words map to season/episode.
 * PART_EPISODE: "Phần 5 - Tập 7" → season 5, episode 7 (Thảo Lác). "Phần N" alone = season N.
 * SEASON_PART: "Mùa 5 - Phần 7" → season 5, episode 7 (Giấc Mộng Tu Tiên). "Phần N" alone = episode N.
 */
export const NUMBERING_STYLE = { PART_EPISODE: "PART_EPISODE", SEASON_PART: "SEASON_PART" } as const;
export type NumberingStyle = (typeof NUMBERING_STYLE)[keyof typeof NUMBERING_STYLE];

/** Default minimum video length for AI_SERIES sources (seconds). */
export const AI_SERIES_MIN_DURATION_SEC = 300;

/** Series label groups (Tag.group): WORLD = setting ("Tu tiên"), TROPE = plot motif ("Hệ thống"). */
export const TAG_GROUP = { WORLD: "WORLD", TROPE: "TROPE" } as const;
export type TagGroup = (typeof TAG_GROUP)[keyof typeof TAG_GROUP];

/** Who put a label on a series (SeriesTag.source). ADMIN-tagged series are never re-tagged automatically. */
export const TAG_SOURCE = { AUTO: "AUTO", ADMIN: "ADMIN" } as const;
export type TagSource = (typeof TAG_SOURCE)[keyof typeof TAG_SOURCE];

/** At most this many untagged series per run are sent to Claude Haiku for a "world" label. */
export const AI_TAG_GUESS_LIMIT = 20;
