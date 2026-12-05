// Arrange a series' videos (from one or many channels) into seasons and episodes. Pure: unit-tested.
import { VIDEO_KIND } from "@/lib/constants";

export type EpisodeVideo = {
  id: string;
  slug: string;
  title: string;
  youtubeId: string;
  thumbnailUrl: string;
  durationSec: number;
  publishedAt: Date;
  channelId: string;
  channelTitle: string;
  viewCount: number;
  videoKind: string;
  seasonFrom: number | null;
  seasonTo: number | null;
  episodeFrom: number | null;
  episodeTo: number | null;
};

/** One logical episode (season, episode): the video we play plus copies from other channels kept as backups. */
export type EpisodeEntry = {
  season: number;
  episode: number;
  primary: EpisodeVideo;
  alternates: EpisodeVideo[];
};

export type SeasonGroup = {
  season: number;
  episodes: EpisodeEntry[];
  /** Videos covering this whole season in one piece ("Phần 11 | …"). Best first. */
  full: EpisodeVideo[];
};

export type GroupedSeries = {
  seasons: SeasonGroup[];
  /** Multi-season / episode-range compilations and complete one-video stories. */
  compilations: EpisodeVideo[];
  /** The viewing order used for "next episode": each season's episodes, or its best full video when it has none. */
  playOrder: EpisodeVideo[];
};

/** Which copy to play: most viewed, then the earliest upload, then id (stable). */
export function preferVideo(a: EpisodeVideo, b: EpisodeVideo): number {
  return b.viewCount - a.viewCount || a.publishedAt.getTime() - b.publishedAt.getTime() || a.id.localeCompare(b.id);
}

export function groupEpisodes(videos: EpisodeVideo[]): GroupedSeries {
  const seasons = new Map<number, { episodes: Map<number, EpisodeVideo[]>; full: EpisodeVideo[] }>();
  const compilations: EpisodeVideo[] = [];
  const seasonOf = (n: number) => {
    let s = seasons.get(n);
    if (!s) seasons.set(n, (s = { episodes: new Map(), full: [] }));
    return s;
  };

  for (const v of videos) {
    const single = v.episodeFrom !== null && (v.episodeTo === null || v.episodeTo === v.episodeFrom);
    if (v.videoKind === VIDEO_KIND.EPISODE && single) {
      const eps = seasonOf(v.seasonFrom ?? 1).episodes;
      const list = eps.get(v.episodeFrom!) ?? [];
      list.push(v);
      eps.set(v.episodeFrom!, list);
    } else if (v.videoKind === VIDEO_KIND.SEASON && v.seasonFrom !== null && (v.seasonTo ?? v.seasonFrom) === v.seasonFrom) {
      seasonOf(v.seasonFrom).full.push(v);
    } else {
      compilations.push(v);
    }
  }

  const grouped: SeasonGroup[] = [...seasons.entries()]
    .sort(([a], [b]) => a - b)
    .map(([season, s]) => ({
      season,
      full: [...s.full].sort(preferVideo),
      episodes: [...s.episodes.entries()]
        .sort(([a], [b]) => a - b)
        .map(([episode, list]) => {
          const [primary, ...alternates] = [...list].sort(preferVideo);
          return { season, episode, primary, alternates };
        }),
    }));

  // Numbered compilations in story order; unnumbered ("Trọn bộ", standalone stories) last.
  const LAST = Number.MAX_SAFE_INTEGER;
  compilations.sort(
    (a, b) =>
      (a.seasonFrom ?? LAST) - (b.seasonFrom ?? LAST) || (a.episodeFrom ?? LAST) - (b.episodeFrom ?? LAST) || preferVideo(a, b),
  );

  const playOrder = grouped.flatMap((s) => (s.episodes.length > 0 ? s.episodes.map((e) => e.primary) : s.full.slice(0, 1)));
  return { seasons: grouped, compilations, playOrder };
}

export type EpisodeNav = {
  /** Index in playOrder of the video being watched (or of the episode it is a backup copy of); -1 when not in it. */
  index: number;
  prev: EpisodeVideo | null;
  next: EpisodeVideo | null;
};

/** Previous/next videos around `movieId`. A backup copy navigates like the episode it duplicates. */
export function episodeNav(grouped: GroupedSeries, movieId: string): EpisodeNav {
  let index = grouped.playOrder.findIndex((v) => v.id === movieId);
  if (index < 0) {
    for (const s of grouped.seasons) {
      const entry = s.episodes.find((e) => e.alternates.some((a) => a.id === movieId));
      if (entry) {
        index = grouped.playOrder.indexOf(entry.primary);
        break;
      }
    }
  }
  if (index < 0) return { index, prev: null, next: null };
  return { index, prev: grouped.playOrder[index - 1] ?? null, next: grouped.playOrder[index + 1] ?? null };
}

/** Short Vietnamese label for a video's place in the series: "Mùa 5 · Tập 9", "Mùa 1–4", "Tập 1–83"… */
export function episodeLabel(v: Pick<EpisodeVideo, "videoKind" | "seasonFrom" | "seasonTo" | "episodeFrom" | "episodeTo">): string {
  const range = (a: number, b: number | null) => (b !== null && b !== a ? `${a}–${b}` : `${a}`);
  const season = v.seasonFrom !== null ? `Mùa ${range(v.seasonFrom, v.seasonTo)}` : "";
  const episode = v.episodeFrom !== null ? `Tập ${range(v.episodeFrom, v.episodeTo)}` : "";
  if (season && episode) return `${season} · ${episode}`;
  if (episode) return episode;
  if (season) return v.videoKind === VIDEO_KIND.SEASON ? `${season} (trọn mùa)` : season;
  return v.videoKind === VIDEO_KIND.COMPILATION ? "Trọn bộ" : "Bản đầy đủ";
}
