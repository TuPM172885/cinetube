// Public series queries (server-only). Only ACTIVE videos an admin CONFIRMED are ever shown.
import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { MOVIE_STATUS, PAGE_SIZE, SERIES_MATCH, SERIES_STATUS } from "@/lib/constants";
import { episodeLabel, episodeNav, groupEpisodes, type EpisodeNav, type EpisodeVideo, type GroupedSeries } from "./group";
import { foldSearch, seriesFormat, storySeconds, type SeriesIndexItem } from "./browse";
import { parseAliases } from "./parse";
import { sortTagSlugs } from "./tags";

/** Videos visible on the public site. */
export const publicEpisodeWhere = {
  status: MOVIE_STATUS.ACTIVE,
  seriesMatch: SERIES_MATCH.CONFIRMED,
} satisfies Prisma.MovieWhereInput;

const visibleSeries = { hiddenByAdmin: false } satisfies Prisma.SeriesWhereInput;

export const episodeVideoSelect = {
  id: true,
  slug: true,
  title: true,
  youtubeId: true,
  thumbnailUrl: true,
  durationSec: true,
  publishedAt: true,
  channelId: true,
  channelTitle: true,
  viewCount: true,
  videoKind: true,
  seasonFrom: true,
  seasonTo: true,
  episodeFrom: true,
  episodeTo: true,
} satisfies Prisma.MovieSelect;

export type SeriesCard = {
  id: string;
  slug: string;
  title: string;
  status: string;
  ageWarning: boolean;
  /** posterUrl, or the newest video's thumbnail. */
  imageUrl: string;
  isPoster: boolean;
  videoCount: number;
  latestAt: Date;
  latestLabel: string;
};

export type SeriesListResult = { series: SeriesCard[]; total: number; page: number; pageCount: number };

/**
 * Series with at least one public video, most recently updated first.
 * Fine for hundreds of series: one groupBy, then one query for the page.
 */
export async function listSeries(
  opts: { status?: string; page?: number; pageSize?: number; /** Only these series. */ ids?: string[] } = {},
): Promise<SeriesListResult> {
  const pageSize = opts.pageSize ?? PAGE_SIZE;
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const status = opts.status === SERIES_STATUS.COMPLETED || opts.status === SERIES_STATUS.ONGOING ? opts.status : undefined;

  const stats = await db.movie.groupBy({
    by: ["seriesId"],
    where: {
      ...publicEpisodeWhere,
      seriesId: opts.ids ? { in: opts.ids } : { not: null },
      series: { ...visibleSeries, ...(status ? { status } : {}) },
    },
    _max: { publishedAt: true },
    _count: { _all: true },
  });
  const sorted = stats
    .filter((s): s is typeof s & { seriesId: string } => s.seriesId !== null)
    .sort((a, b) => (b._max.publishedAt?.getTime() ?? 0) - (a._max.publishedAt?.getTime() ?? 0));
  const total = sorted.length;
  const slice = sorted.slice((page - 1) * pageSize, page * pageSize);
  const ids = slice.map((s) => s.seriesId);
  if (ids.length === 0) return { series: [], total, page, pageCount: Math.max(1, Math.ceil(total / pageSize)) };

  const [rows, newest] = await Promise.all([
    db.series.findMany({
      where: { id: { in: ids } },
      select: { id: true, slug: true, title: true, status: true, ageWarning: true, posterUrl: true },
    }),
    db.movie.findMany({
      where: { ...publicEpisodeWhere, seriesId: { in: ids } },
      orderBy: { publishedAt: "desc" },
      distinct: ["seriesId"],
      select: { seriesId: true, thumbnailUrl: true, videoKind: true, seasonFrom: true, seasonTo: true, episodeFrom: true, episodeTo: true },
    }),
  ]);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const newestBy = new Map(newest.map((m) => [m.seriesId, m]));

  const series = slice.flatMap((s) => {
    const r = byId.get(s.seriesId);
    if (!r) return [];
    const latest = newestBy.get(s.seriesId);
    return [
      {
        id: r.id,
        slug: r.slug,
        title: r.title,
        status: r.status,
        ageWarning: r.ageWarning,
        imageUrl: r.posterUrl ?? latest?.thumbnailUrl ?? "",
        isPoster: Boolean(r.posterUrl),
        videoCount: s._count._all,
        latestAt: s._max.publishedAt ?? new Date(0),
        latestLabel: latest ? episodeLabel(latest) : "",
      },
    ];
  });
  return { series, total, page, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export type SeriesDetail = {
  id: string;
  slug: string;
  title: string;
  description: string;
  posterUrl: string | null;
  status: string;
  isAI: boolean;
  /** The series or any of its sources is marked 18+. */
  ageWarning: boolean;
  /** Label slugs in list order (./tags). */
  tags: string[];
  videos: EpisodeVideo[];
  grouped: GroupedSeries;
  /** Channels that uploaded the public videos, most videos first. */
  channels: Array<{ channelId: string; channelTitle: string; count: number }>;
};

/** A visible series with its public videos grouped, or null. Memoized per request. */
export const getSeriesBySlug = cache(async (slug: string): Promise<SeriesDetail | null> => {
  if (!slug || slug.length > 200) return null;
  const s = await db.series.findFirst({
    where: { slug, ...visibleSeries },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      posterUrl: true,
      status: true,
      isAI: true,
      ageWarning: true,
      tags: { select: { tag: { select: { slug: true } } } },
      videos: {
        where: publicEpisodeWhere,
        select: { ...episodeVideoSelect, source: { select: { ageWarning: true } } },
      },
    },
  });
  if (!s) return null;
  const videos: EpisodeVideo[] = s.videos.map((row) => {
    const { source, ...v } = row;
    void source;
    return v;
  });
  const channelCounts = new Map<string, { channelId: string; channelTitle: string; count: number }>();
  for (const v of videos) {
    const c = channelCounts.get(v.channelId) ?? { channelId: v.channelId, channelTitle: v.channelTitle, count: 0 };
    c.count++;
    channelCounts.set(v.channelId, c);
  }
  return {
    id: s.id,
    slug: s.slug,
    title: s.title,
    description: s.description,
    posterUrl: s.posterUrl,
    status: s.status,
    isAI: s.isAI,
    ageWarning: s.ageWarning || s.videos.some((v) => v.source?.ageWarning),
    tags: sortTagSlugs(s.tags.map((t) => t.tag.slug)),
    videos,
    grouped: groupEpisodes(videos),
    channels: [...channelCounts.values()].sort((a, b) => b.count - a.count),
  };
});

export type EpisodeContext = {
  series: Pick<SeriesDetail, "id" | "slug" | "title" | "ageWarning" | "isAI" | "grouped">;
  current: EpisodeVideo | undefined;
  label: string;
  nav: EpisodeNav;
};

/** Series context for the watch page of a video that belongs to a series (null for ordinary films). */
export async function getEpisodeContext(movie: { id: string; seriesId: string | null }): Promise<EpisodeContext | null> {
  if (!movie.seriesId) return null;
  const slugRow = await db.series.findFirst({ where: { id: movie.seriesId, ...visibleSeries }, select: { slug: true } });
  if (!slugRow) return null;
  const series = await getSeriesBySlug(slugRow.slug);
  if (!series) return null;
  const current = series.videos.find((v) => v.id === movie.id);
  return {
    series,
    current,
    label: current ? episodeLabel(current) : "",
    nav: episodeNav(series.grouped, movie.id),
  };
}

/** Slugs for the sitemap. */
export async function listSeriesSlugs(): Promise<Array<{ slug: string; updatedAt: Date }>> {
  return db.series.findMany({
    where: { ...visibleSeries, videos: { some: publicEpisodeWhere } },
    select: { slug: true, updatedAt: true },
  });
}

/**
 * Every visible series with a public video, as the home catalog needs it (filtered in memory by ./browse).
 * Three queries regardless of size; cached as a whole by cachedSeriesIndex().
 */
export async function getSeriesIndex(): Promise<SeriesIndexItem[]> {
  const videos = await db.movie.findMany({
    where: { ...publicEpisodeWhere, seriesId: { not: null }, series: visibleSeries },
    orderBy: { publishedAt: "desc" },
    select: {
      seriesId: true,
      title: true,
      durationSec: true,
      viewCount: true,
      publishedAt: true,
      thumbnailUrl: true,
      videoKind: true,
      seasonFrom: true,
      seasonTo: true,
      episodeFrom: true,
      episodeTo: true,
      source: { select: { ageWarning: true } },
    },
  });
  const bySeries = new Map<string, typeof videos>();
  for (const v of videos) bySeries.set(v.seriesId!, [...(bySeries.get(v.seriesId!) ?? []), v]);
  const rows = await db.series.findMany({
    where: { id: { in: [...bySeries.keys()] } },
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      ageWarning: true,
      posterUrl: true,
      aliases: true,
      tags: { select: { tag: { select: { slug: true } } } },
    },
  });
  return rows.map((s) => {
    const vids = bySeries.get(s.id)!; // newest first
    const latest = vids[0];
    return {
      id: s.id,
      slug: s.slug,
      title: s.title,
      status: s.status,
      ageWarning: s.ageWarning || vids.some((v) => v.source?.ageWarning),
      imageUrl: s.posterUrl ?? latest.thumbnailUrl,
      isPoster: Boolean(s.posterUrl),
      videoCount: vids.length,
      latestAt: latest.publishedAt,
      latestLabel: episodeLabel(latest),
      format: seriesFormat(vids.map((v) => v.videoKind)),
      totalSec: storySeconds(vids),
      views: vids.reduce((n, v) => n + v.viewCount, 0),
      tags: sortTagSlugs(s.tags.map((t) => t.tag.slug)),
      searchText: foldSearch([s.title, ...parseAliases(s.aliases), ...vids.map((v) => v.title)].join(" ")),
    };
  });
}
