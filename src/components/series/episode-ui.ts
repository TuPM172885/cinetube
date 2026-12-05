// Pure helpers for compact episode pickers (watch-page strip, number grid). No React here.
import { VIDEO_KIND } from "@/lib/constants";
import { episodeLabel, type EpisodeVideo } from "@/lib/series/group";

type Numbered = Pick<EpisodeVideo, "videoKind" | "seasonFrom" | "seasonTo" | "episodeFrom" | "episodeTo">;

/** "M5 · T9" for an episode (season shown only when known), the long label otherwise. */
export function shortEpisodeLabel(v: Numbered, withSeason = true): string {
  if (v.videoKind === VIDEO_KIND.EPISODE && v.episodeFrom !== null) {
    const ep = v.episodeTo !== null && v.episodeTo !== v.episodeFrom ? `${v.episodeFrom}–${v.episodeTo}` : `${v.episodeFrom}`;
    return withSeason && v.seasonFrom !== null ? `M${v.seasonFrom} · T${ep}` : `Tập ${ep}`;
  }
  return episodeLabel(v);
}

/**
 * Slice of `items` around `index`: `before` items ahead of it and `after` behind, shifted to keep the
 * total size when near either end. index < 0 starts at the beginning.
 */
export function episodeWindow<T>(items: T[], index: number, before = 2, after = 10): T[] {
  const size = before + after + 1;
  if (items.length <= size) return items;
  const i = Math.max(0, index);
  const start = Math.min(Math.max(0, i - before), items.length - size);
  return items.slice(start, start + size);
}

export type EpisodeRange = { from: number; to: number; label: string };

/** Split `count` items into tabs of `size`: [{from:0,to:49,label:"1–50"}, …] (labels are 1-based positions). */
export function chunkRanges(count: number, size = 50): EpisodeRange[] {
  const out: EpisodeRange[] = [];
  for (let from = 0; from < count; from += size) {
    const to = Math.min(count, from + size) - 1;
    out.push({ from, to, label: from === to ? `${from + 1}` : `${from + 1}–${to + 1}` });
  }
  return out;
}

/** Index of the range that contains position `index` (0 when none). */
export function rangeOf(ranges: EpisodeRange[], index: number): number {
  const r = ranges.findIndex((x) => index >= x.from && index <= x.to);
  return r < 0 ? 0 : r;
}
