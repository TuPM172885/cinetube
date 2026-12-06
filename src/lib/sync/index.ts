// Sync engine (owner: Agent A). YouTube -> Movie, health checks, TMDB/AI enrichment.
// Server-only: imports the DB and env. Everything degrades gracefully without API keys (demo mode).
import type { Prisma, Source } from "@prisma/client";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { AI_SERIES_MIN_DURATION_SEC, MOVIE_STATUS, SOURCE_KIND, SOURCE_TYPE, SYNC_KIND } from "@/lib/constants";
import type { SyncResult } from "@/lib/types";
import { uniqueSlug } from "@/lib/slug";
import {
  bestThumbnail,
  createYouTubeClient,
  evaluateVideo,
  parseSourceInput,
  YouTubeApiError,
  type VideoFields,
  type YouTubeClient,
  type YtVideo,
} from "@/lib/youtube";
import { createTmdbClient } from "@/lib/tmdb";
import { fetchRssVideoIds } from "@/lib/youtube/rss";
import { summarizeMovie } from "@/lib/ai/summary";
import { genresForTmdbIds } from "./genres";
import { decideHealth } from "./health";
import { deriveEpisodeFields, type EpisodeFields } from "@/lib/series/assign";
import { parseAliases, type SeriesCandidate } from "@/lib/series/parse";
import { aiGuessUnmatched, autoConfirmSeries } from "@/lib/series/auto";
import { retagSeriesSafely } from "@/lib/series/tagging";
import {
  forEachLimited,
  PLAYLIST_HARD_CAP,
  planVideoFetch,
  remainingMessage,
  SYNC_TIME_BUDGET_MS,
  truncationWarning,
  WRITE_CONCURRENCY,
  uniqueViolationTarget,
  uploadsCutoff,
  uploadsPageIsSettled,
} from "./plan";

export { STANDARD_GENRES } from "./genres";

export const DEMO_MODE_MESSAGE =
  "ChÆ°a cáº¥u hÃ¬nh YOUTUBE_API_KEY â€” Ä‘ang á»Ÿ cháº¿ Ä‘á»™ demo (chá»‰ dÃ¹ng dá»¯ liá»‡u seed). ThÃªm key vÃ o .env Ä‘á»ƒ Ä‘á»“ng bá»™ tá»« YouTube.";

/** Hard cap on playlist items scanned per source per sync (ids: 1 quota unit / 50; details only for new ids). */
export const DEFAULT_MAX_VIDEOS_PER_SOURCE = PLAYLIST_HARD_CAP;

/** True when YOUTUBE_API_KEY is set (otherwise the app is in demo mode). */
export function isYoutubeConfigured(): boolean {
  return env.YOUTUBE_API_KEY.trim().length > 0;
}
export function isTmdbConfigured(): boolean {
  return env.TMDB_API_KEY.trim().length > 0;
}
export function isAiConfigured(): boolean {
  return env.ANTHROPIC_API_KEY.trim().length > 0;
}

function youtube(): YouTubeClient {
  if (!isYoutubeConfigured()) throw new Error(DEMO_MODE_MESSAGE);
  return createYouTubeClient(env.YOUTUBE_API_KEY);
}

type SourceRules = Pick<Source, "kind" | "minDurationSec">;

/** Minimum video length for a source: its own setting, else 5 min for AI series, else MIN_MOVIE_DURATION_MIN. */
export function minDurationSecFor(source: SourceRules | null | undefined, envMinutes = env.MIN_MOVIE_DURATION_MIN): number {
  if (source?.minDurationSec != null) return Math.max(0, source.minDurationSec);
  if (source?.kind === SOURCE_KIND.AI_SERIES) return AI_SERIES_MIN_DURATION_SEC;
  return envMinutes * 60;
}

function filterOptions(source?: SourceRules | null) {
  return { minDurationSec: minDurationSecFor(source), region: env.APP_REGION.toUpperCase() };
}

function emptyResult(sourceId: string | null): SyncResult {
  return { sourceId, added: 0, updated: 0, hidden: 0, skipped: 0 };
}

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

// ---------------------------------------------------------------------------------------------
// A2 addSource
// ---------------------------------------------------------------------------------------------

/** Per-source settings chosen when adding a source (all optional; defaults = an ordinary MOVIE source). */
export type SourceSettings = {
  kind?: string;
  minDurationSec?: number | null;
  ageWarning?: boolean;
  numberingStyle?: string | null;
};

/** Parse a YouTube channel/playlist URL, @handle, or raw id; create the Source. Throws a user-readable Error on bad input. */
export async function addSource(input: string, settings: SourceSettings = {}): Promise<Source> {
  const parsed = parseSourceInput(input); // throws SourceInputError (Vietnamese message)
  const yt = youtube();

  try {
    if (parsed.kind === "playlist") {
      await assertNotExists(parsed.playlistId);
      const pl = await yt.getPlaylist(parsed.playlistId);
      if (!pl?.snippet) throw new Error(`KhÃ´ng tÃ¬m tháº¥y playlist ${parsed.playlistId} (playlist bá»‹ xÃ³a hoáº·c Ä‘ang á»Ÿ cháº¿ Ä‘á»™ riÃªng tÆ°).`);
      return await db.source.create({
        data: {
          ...settings,
          type: SOURCE_TYPE.PLAYLIST,
          youtubeId: pl.id,
          title: pl.snippet.title,
          thumbnailUrl: bestThumbnail(pl.snippet.thumbnails) || null,
        },
      });
    }

    let channelId: string | undefined;
    if (parsed.kind === "video") {
      const [video] = await yt.getVideos([parsed.videoId]);
      if (!video?.snippet) throw new Error(`KhÃ´ng tÃ¬m tháº¥y video ${parsed.videoId}.`);
      channelId = video.snippet.channelId;
    }
    const lookup =
      parsed.kind === "channel" ? { id: parsed.channelId }
      : parsed.kind === "handle" ? { handle: parsed.handle }
      : parsed.kind === "username" ? { username: parsed.username }
      : { id: channelId! };
    const ch = await yt.getChannel(lookup);
    if (!ch?.snippet) throw new Error(`KhÃ´ng tÃ¬m tháº¥y kÃªnh YouTube "${input.trim()}".`);
    await assertNotExists(ch.id);
    return await db.source.create({
      data: {
        ...settings,
        type: SOURCE_TYPE.CHANNEL,
        youtubeId: ch.id,
        title: ch.snippet.title,
        thumbnailUrl: bestThumbnail(ch.snippet.thumbnails) || null,
        uploadsPlaylistId: ch.contentDetails?.relatedPlaylists?.uploads ?? null,
      },
    });
  } catch (e) {
    if (isUniqueViolation(e)) throw new Error("Nguá»“n nÃ y Ä‘Ã£ cÃ³ trong danh sÃ¡ch.");
    throw e;
  }
}

async function assertNotExists(youtubeId: string) {
  const existing = await db.source.findUnique({ where: { youtubeId } });
  if (existing) throw new Error(`Nguá»“n nÃ y Ä‘Ã£ cÃ³ trong danh sÃ¡ch ("${existing.title}").`);
}

function isUniqueViolation(e: unknown): boolean {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
}

// ---------------------------------------------------------------------------------------------
// A3 syncSource / syncAllSources
// ---------------------------------------------------------------------------------------------

export type SyncSourceOptions = {
  /** Cap on playlist items scanned (default and maximum: PLAYLIST_HARD_CAP). */
  maxVideos?: number;
  /** Channels: disable the newest-first early stop and scan the whole uploads playlist. */
  fullScan?: boolean;
  /** Stop starting new writes after this long (default SYNC_TIME_BUDGET_MS); the rest waits for the next run. */
  timeBudgetMs?: number;
};

/**
 * Pull new/updated videos for one source into Movie. Writes a SyncLog. Throws only when the source does not exist.
 * Ids are scanned cheaply (1 unit / 50); video details are fetched only for ids not stored yet, plus a
 * bounded refresh of stored ones. Uploads playlists (newest first) stop paging once a page has nothing new.
 */
export async function syncSource(sourceId: string, options: SyncSourceOptions = {}): Promise<SyncResult> {
  const source = await db.source.findUnique({ where: { id: sourceId } });
  if (!source) throw new Error(`KhÃ´ng tÃ¬m tháº¥y nguá»“n ${sourceId}.`);

  const startedAt = Date.now();
  const timeBudget = options.timeBudgetMs ?? SYNC_TIME_BUDGET_MS;
  const result = emptyResult(source.id);
  const log = await db.syncLog.create({ data: { kind: SYNC_KIND.SOURCE, sourceId: source.id } });

  try {
    const yt = youtube();
    const playlistId = await resolvePlaylistId(yt, source);
    const cap = Math.min(PLAYLIST_HARD_CAP, Math.max(1, options.maxVideos ?? PLAYLIST_HARD_CAP));
    const isUploads = source.type !== SOURCE_TYPE.PLAYLIST;
    const cutoff = uploadsCutoff(source.lastSyncedAt);
    const scan = await yt.scanPlaylist(playlistId, {
      max: cap,
      stopAfterPage:
        isUploads && !options.fullScan
          ? async (page) => uploadsPageIsSettled(page.entries, await storedYoutubeIds(page.videoIds), cutoff)
          : undefined,
    });
    const known = await storedYoutubeIds(scan.ids);
    const plan = planVideoFetch(scan.ids, known);
    // New ids first, so a run cut short by the time budget spends it on imports, not refreshes.
    const videos = await yt.getVideos([...plan.newIds, ...plan.refreshIds]);
    const { deferred, ...counts } = await upsertVideos(videos, source.id, { deadline: startedAt + timeBudget });
    Object.assign(result, counts);
    if (deferred > 0) {
      // Not complete: keep lastSyncedAt so the next run scans the whole list again and imports the rest.
      result.remaining = deferred;
      result.error = remainingMessage(counts.added, deferred);
      console.warn(`[sync] source ${source.id}: time budget reached, ${deferred} videos deferred.`);
    } else if (scan.truncated) {
      result.error = truncationWarning(cap);
      console.warn(`[sync] source ${source.id}: ${result.error}`);
    } else {
      // A truncated scan must not advance lastSyncedAt: the uploads early-stop would then
      // treat the unscanned tail as already seen and never import it.
      await db.source.update({ where: { id: source.id }, data: { lastSyncedAt: new Date() } });
    }
  } catch (e) {
    result.error = errorMessage(e);
  }

  await db.syncLog.update({
    where: { id: log.id },
    data: { finishedAt: new Date(), added: result.added, updated: result.updated, hidden: result.hidden, error: result.error ?? null },
  });
  return result;
}

async function resolvePlaylistId(yt: YouTubeClient, source: Source): Promise<string> {
  if (source.type === SOURCE_TYPE.PLAYLIST) return source.youtubeId;
  if (source.uploadsPlaylistId) return source.uploadsPlaylistId;
  const ch = await yt.getChannel({ id: source.youtubeId });
  const uploads = ch?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploads) throw new Error(`KhÃ´ng tÃ¬m tháº¥y kÃªnh ${source.youtubeId} hoáº·c kÃªnh khÃ´ng cÃ³ video táº£i lÃªn.`);
  await db.source.update({
    where: { id: source.id },
    data: { uploadsPlaylistId: uploads, ...(ch?.snippet?.title ? { title: ch.snippet.title } : {}) },
  });
  return uploads;
}

/**
 * Upsert a batch of YouTube videos. New videos must pass every catalog rule; already stored ones get
 * their stats/flags refreshed and are hidden or restored according to `decideHealth`.
 */
export async function upsertVideos(videos: YtVideo[], sourceId: string | null, run: { deadline?: number } = {}) {
  const counts = { added: 0, updated: 0, hidden: 0, skipped: 0, deferred: 0 };
  if (videos.length === 0) return counts;
  const source = sourceId
    ? await db.source.findUnique({ where: { id: sourceId }, select: { kind: true, minDurationSec: true, numberingStyle: true } })
    : null;
  const opts = filterOptions(source);
  const isAiSeries = source?.kind === SOURCE_KIND.AI_SERIES;
  const candidates = isAiSeries ? await seriesCandidates() : [];
  const existing: StoredMovie[] = [];
  for (const chunk of chunks(videos.map((v) => v.id), ID_CHUNK)) {
    existing.push(...(await db.movie.findMany({ where: { youtubeId: { in: chunk } }, select: STORED_MOVIE_SELECT })));
  }
  const byYoutubeId = new Map(existing.map((m) => [m.youtubeId, m]));
  const newEpisodeIds: string[] = [];

  // A few writes in flight at once (DB round trips dominate); stop starting new ones past the deadline.
  const { notStarted } = await forEachLimited(
    videos,
    WRITE_CONCURRENCY,
    async (video) => {
      const verdict = evaluateVideo(video, opts);
      let stored = byYoutubeId.get(video.id);

      if (!stored) {
        if (!verdict.ok) {
          counts.skipped++;
          return;
        }
        const episode = isAiSeries
          ? deriveEpisodeFields(verdict.fields.title, { style: source?.numberingStyle, channelTitle: verdict.fields.channelTitle, candidates })
          : null;
        const created = await createMovie(verdict.fields, sourceId, episode);
        if (created.ok) {
          counts.added++;
          if (episode) newEpisodeIds.push(created.id);
          return;
        }
        // A concurrent sync stored this video first: refresh that row instead.
        stored = created.existing ?? undefined;
        if (!stored) {
          counts.skipped++;
          return;
        }
      }

      const decision = decideHealth(stored, verdict, opts.region);
      const f = verdict.fields;
      await db.movie.update({
        where: { id: stored.id },
        data: {
          ...(f ? refreshableFields(f) : {}),
          status: decision.status,
          embeddable: decision.embeddable,
          blockedRegions: decision.blockedRegions,
          lastCheckedAt: new Date(),
        },
      });
      if (decision.change === "hidden") counts.hidden++;
      else counts.updated++;
    },
    () => run.deadline !== undefined && Date.now() > run.deadline,
  );
  counts.deferred = notStarted;
  if (newEpisodeIds.length > 0) await assignNewEpisodes(newEpisodeIds, candidates);
  return counts;
}

/**
 * GÄ2 for newly added AI-series videos: let Claude Haiku suggest a series for those the alias match
 * missed, then publish the alias-matched episodes that continue a confirmed run. Never fails a sync.
 */
async function assignNewEpisodes(movieIds: string[], candidates: SeriesCandidate[]) {
  try {
    await aiGuessUnmatched(movieIds, candidates);
    const rows = await db.movie.findMany({ where: { id: { in: movieIds }, seriesId: { not: null } }, select: { seriesId: true } });
    const seriesIds = [...new Set(rows.map((r) => r.seriesId!))];
    if (seriesIds.length > 0) {
      await autoConfirmSeries(seriesIds);
      // New public episodes bring new title words: refresh the series labels.
      await retagSeriesSafely(seriesIds, { ai: true });
    }
  } catch (e) {
    console.warn("[sync] series auto-assign failed:", errorMessage(e));
  }
}

const STORED_MOVIE_SELECT = {
  id: true,
  youtubeId: true,
  status: true,
  embeddable: true,
  blockedRegions: true,
  hiddenByAdmin: true,
} as const;

type StoredMovie = { id: string; youtubeId: string; status: string; embeddable: boolean; blockedRegions: string; hiddenByAdmin: boolean };

/** Keep `IN (...)` lists well under SQLite's bound-parameter limit. */
const ID_CHUNK = 500;

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Which of these YouTube ids already have a Movie row. */
async function storedYoutubeIds(ids: string[]): Promise<Set<string>> {
  const found = new Set<string>();
  for (const chunk of chunks([...new Set(ids)], ID_CHUNK)) {
    const rows = await db.movie.findMany({ where: { youtubeId: { in: chunk } }, select: { youtubeId: true } });
    for (const r of rows) found.add(r.youtubeId);
  }
  return found;
}

/** Fields we keep in sync with YouTube on every pass (title edits, new thumbnail, views). */
function refreshableFields(f: VideoFields): Prisma.MovieUpdateInput {
  return {
    title: f.title,
    description: f.description,
    thumbnailUrl: f.thumbnailUrl,
    ...(f.durationSec > 0 ? { durationSec: f.durationSec } : {}),
    viewCount: f.viewCount,
    channelTitle: f.channelTitle,
  };
}

type CreateOutcome = { ok: true; id: string } | { ok: false; existing: StoredMovie | null };

/**
 * Insert a new movie. Unique-constraint races are resolved by inspecting the P2002 target:
 * slug â†’ retry once with a slug embedding the (unique) video id; youtubeId â†’ another sync stored the
 * video first, return that row so the caller updates it. Never throws for P2002, so a batch is never aborted.
 */
async function createMovie(f: VideoFields, sourceId: string | null, episode: EpisodeFields | null = null): Promise<CreateOutcome> {
  const isTaken = async (slug: string) => (await db.movie.findUnique({ where: { slug }, select: { id: true } })) !== null;
  const { seriesId, ...episodeCols } = episode ?? { seriesId: null };
  const data = (slug: string): Prisma.MovieCreateInput => ({
    ...f,
    ...episodeCols,
    ...(seriesId ? { series: { connect: { id: seriesId } } } : {}),
    slug,
    status: MOVIE_STATUS.ACTIVE,
    lastCheckedAt: new Date(),
    ...(sourceId ? { source: { connect: { id: sourceId } } } : {}),
  });
  const baseSlug = await uniqueSlug(f.title, isTaken, f.youtubeId);
  const slugs = [baseSlug, `${baseSlug}-${f.youtubeId.toLowerCase().replace(/[^a-z0-9]/g, "")}`];

  for (const slug of slugs) {
    try {
      const row = await db.movie.create({ data: data(slug), select: { id: true } });
      return { ok: true, id: row.id };
    } catch (e) {
      const target = uniqueViolationTarget(e);
      if (target === null) throw e;
      // The row for this video may now exist (youtubeId conflict, or an unreadable target).
      const existing = await db.movie.findUnique({ where: { youtubeId: f.youtubeId }, select: STORED_MOVIE_SELECT });
      if (existing || target === "youtubeId") return { ok: false, existing };
      // slug (or unknown target with no row for this video): try the next slug.
    }
  }
  console.warn(`[sync] could not find a free slug for video ${f.youtubeId}; skipped.`);
  return { ok: false, existing: null };
}

/** Sync every enabled source, one after another. Never throws; per-source errors are in each result. */
export async function syncAllSources(options: Pick<SyncSourceOptions, "fullScan"> = {}): Promise<SyncResult[]> {
  if (!isYoutubeConfigured()) return [{ ...emptyResult(null), error: DEMO_MODE_MESSAGE }];
  const sources = await db.source.findMany({ where: { enabled: true }, orderBy: { createdAt: "asc" } });
  const results: SyncResult[] = [];
  for (const s of sources) {
    try {
      const r = await syncSource(s.id, options);
      results.push(r);
      // No point hammering the API once the daily quota is gone.
      if (r.error && /quota/i.test(r.error)) break;
    } catch (e) {
      results.push({ ...emptyResult(s.id), error: errorMessage(e) });
    }
  }
  return results;
}

// ---------------------------------------------------------------------------------------------
// GÄ2 RSS check (hourly)
// ---------------------------------------------------------------------------------------------

export type RssCheckResult = { sources: number; newIds: number; added: number; skipped: number; errors: string[] };

/**
 * Read every enabled source's RSS feed (free) and import the videos not stored yet. Costs one
 * videos.list call per 50 new ids, so it can run every hour. Leaves lastSyncedAt alone: the daily
 * full sync still pages the uploads playlist for anything the 15-item feed missed.
 */
export async function checkRssFeeds(fetchImpl: typeof fetch = fetch): Promise<RssCheckResult> {
  const result: RssCheckResult = { sources: 0, newIds: 0, added: 0, skipped: 0, errors: [] };
  if (!isYoutubeConfigured()) return { ...result, errors: [DEMO_MODE_MESSAGE] };
  const yt = youtube();
  const sources = await db.source.findMany({
    where: { enabled: true },
    orderBy: { createdAt: "asc" },
    select: { id: true, type: true, youtubeId: true, title: true },
  });

  for (const s of sources) {
    result.sources++;
    try {
      const ids = await fetchRssVideoIds(s, fetchImpl);
      const known = await storedYoutubeIds(ids);
      const fresh = ids.filter((id) => !known.has(id));
      if (fresh.length === 0) continue;
      result.newIds += fresh.length;
      const counts = await upsertVideos(await yt.getVideos(fresh), s.id);
      result.added += counts.added;
      result.skipped += counts.skipped;
    } catch (e) {
      result.errors.push(`${s.title}: ${errorMessage(e)}`);
      if (/quota/i.test(errorMessage(e))) break;
    }
  }

  // Quiet hours would flood the log page: only record runs that imported something or failed.
  if (result.added > 0 || result.errors.length > 0) {
    const now = new Date();
    await db.syncLog.create({
      data: {
        kind: SYNC_KIND.RSS,
        startedAt: now,
        finishedAt: now,
        added: result.added,
        error: result.errors.length ? result.errors.slice(0, 5).join("; ") : null,
      },
    });
  }
  return result;
}

// ---------------------------------------------------------------------------------------------
// A4 checkMoviesHealth
// ---------------------------------------------------------------------------------------------

/** Re-check stored movies (deleted, private, not embeddable, region-blocked) and hide broken ones. */
export async function checkMoviesHealth(limit = 200): Promise<SyncResult> {
  const result = emptyResult(null);
  if (!isYoutubeConfigured()) return { ...result, error: DEMO_MODE_MESSAGE };

  const log = await db.syncLog.create({ data: { kind: SYNC_KIND.HEALTH_CHECK } });
  try {
    const yt = youtube();
    const opts = filterOptions();
    // Least recently checked first, so repeated runs rotate through the whole catalog.
    const movies = await db.movie.findMany({
      orderBy: [{ lastCheckedAt: "asc" }, { createdAt: "asc" }],
      take: Math.max(1, limit),
      select: STORED_MOVIE_SELECT,
    });
    const videos = await yt.getVideos(movies.map((m) => m.youtubeId));
    const byId = new Map(videos.map((v) => [v.id, v]));

    for (const movie of movies) {
      const verdict = evaluateVideo(byId.get(movie.youtubeId), opts);
      const decision = decideHealth(movie, verdict, opts.region);
      const f = verdict.fields;
      await db.movie.update({
        where: { id: movie.id },
        data: {
          ...(f ? { viewCount: f.viewCount, thumbnailUrl: f.thumbnailUrl } : {}),
          status: decision.status,
          embeddable: decision.embeddable,
          blockedRegions: decision.blockedRegions,
          lastCheckedAt: new Date(),
        },
      });
      if (decision.change === "hidden") result.hidden++;
      else if (decision.change === "recovered") result.updated++;
      else result.skipped++; // checked, unchanged
    }
  } catch (e) {
    result.error = errorMessage(e);
  }

  await db.syncLog.update({
    where: { id: log.id },
    data: { finishedAt: new Date(), updated: result.updated, hidden: result.hidden, error: result.error ?? null },
  });
  return result;
}

// ---------------------------------------------------------------------------------------------
// A5 enrichMovies
// ---------------------------------------------------------------------------------------------

const NOT_AI_SERIES = {
  OR: [{ sourceId: null }, { source: { kind: { not: SOURCE_KIND.AI_SERIES } } }],
} satisfies Prisma.MovieWhereInput;

/** Every visible series as a matching candidate (title + aliases). */
export async function seriesCandidates(): Promise<SeriesCandidate[]> {
  const rows = await db.series.findMany({ where: { hiddenByAdmin: false }, select: { id: true, title: true, aliases: true } });
  return rows.map((r) => ({ id: r.id, title: r.title, aliases: parseAliases(r.aliases) }));
}

/** tmdbId value meaning "looked up on TMDB, no match" â€” prevents re-searching the same title forever. */
export const TMDB_NO_MATCH = 0;

/** Fill TMDB metadata and AI summaries for movies missing them. Silently does nothing without keys. */
export async function enrichMovies(limit = 50): Promise<SyncResult> {
  const result = emptyResult(null);
  const useTmdb = isTmdbConfigured();
  const useAi = isAiConfigured();
  if (!useTmdb && !useAi) return result;

  const log = await db.syncLog.create({ data: { kind: SYNC_KIND.ENRICH } });
  const touched = new Set<string>();
  const errors: string[] = [];

  if (useTmdb) {
    const tmdb = createTmdbClient(env.TMDB_API_KEY);
    const movies = await db.movie.findMany({
      // AI series are not on TMDB: searching their titles would only attach wrong posters.
      where: { tmdbId: null, status: { not: MOVIE_STATUS.REMOVED }, ...NOT_AI_SERIES },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: { id: true, title: true, releaseYear: true, posterUrl: true, backdropUrl: true, overview: true, rating: true, country: true },
    });
    for (const m of movies) {
      try {
        const match = await tmdb.searchMovie(m.title, m.releaseYear);
        if (!match) {
          await db.movie.update({ where: { id: m.id }, data: { tmdbId: TMDB_NO_MATCH } });
          result.skipped++;
          continue;
        }
        const genres = genresForTmdbIds(match.genreIds);
        await db.movie.update({
          where: { id: m.id },
          data: {
            tmdbId: match.tmdbId,
            // Never overwrite data that is already there (seed / admin edits win).
            posterUrl: m.posterUrl ?? match.posterUrl,
            backdropUrl: m.backdropUrl ?? match.backdropUrl,
            overview: m.overview ?? match.overview,
            releaseYear: m.releaseYear ?? match.releaseYear,
            rating: m.rating ?? match.rating,
            country: m.country ?? match.originCountry,
            genres: {
              connectOrCreate: genres.map((g) => ({ where: { slug: g.slug }, create: { slug: g.slug, name: g.name } })),
            },
          },
        });
        touched.add(m.id);
      } catch (e) {
        errors.push(`TMDB: ${errorMessage(e)}`);
        if (/khÃ´ng há»£p lá»‡|429/.test(errorMessage(e))) break; // bad key / rate limited: stop this pass
      }
    }
  }

  if (useAi) {
    const movies = await db.movie.findMany({
      where: { aiSummary: null, status: MOVIE_STATUS.ACTIVE },
      orderBy: { viewCount: "desc" },
      take: limit,
      select: { id: true, title: true, description: true, overview: true, releaseYear: true },
    });
    for (const m of movies) {
      try {
        const summary = await summarizeMovie(m, env.ANTHROPIC_API_KEY);
        if (!summary) {
          result.skipped++;
          continue;
        }
        await db.movie.update({ where: { id: m.id }, data: { aiSummary: summary } });
        touched.add(m.id);
      } catch (e) {
        errors.push(`AI: ${errorMessage(e)}`);
        if (/khÃ´ng há»£p lá»‡|429/.test(errorMessage(e))) break;
      }
    }
  }

  result.updated = touched.size;
  if (errors.length) result.error = [...new Set(errors)].slice(0, 5).join("; ");
  await db.syncLog.update({
    where: { id: log.id },
    data: { finishedAt: new Date(), updated: result.updated, error: result.error ?? null },
  });
  return result;
}

export { YouTubeApiError };
