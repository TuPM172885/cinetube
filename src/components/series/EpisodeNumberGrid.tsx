import Link from "next/link";
import type { EpisodeVideo } from "@/lib/series/group";
import type { ProgressState } from "@/lib/user";
import { cx } from "@/components/ui/cx";
import { chunkRanges, rangeOf, shortEpisodeLabel } from "./episode-ui";

const RANGE_SIZE = 50;

/**
 * Compact episode picker: 44px number tiles (✓ watched, bar = in progress, gold = next to watch).
 * Long seasons are split into collapsible ranges ("1–50", "51–100") with the range holding
 * `highlightId` open. No JS needed (<details>).
 */
export default function EpisodeNumberGrid({
  videos,
  progress = {},
  highlightId,
}: {
  videos: EpisodeVideo[];
  progress?: Record<string, ProgressState>;
  highlightId?: string;
}) {
  const ranges = chunkRanges(videos.length, RANGE_SIZE);
  const highlightIndex = highlightId ? videos.findIndex((v) => v.id === highlightId) : -1;
  const openRange = rangeOf(ranges, highlightIndex);

  const grid = (slice: EpisodeVideo[]) => (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-2">
      {slice.map((v) => {
        const p = progress[v.id];
        const isNext = v.id === highlightId;
        const label = shortEpisodeLabel(v, false).replace(/^Tập /, "");
        return (
          <li key={v.id}>
            <Link
              href={`/movies/${v.slug}`}
              title={shortEpisodeLabel(v)}
              aria-label={`${shortEpisodeLabel(v)}${p?.finished ? ", đã xem" : ""}${isNext ? ", xem tiếp" : ""}`}
              className={cx(
                "relative grid h-11 place-items-center overflow-hidden rounded-lg border text-sm font-semibold tabular-nums transition active:scale-95",
                isNext
                  ? "border-accent bg-accent text-accent-foreground"
                  : p?.finished
                    ? "border-line bg-surface text-subtle"
                    : "border-line bg-surface-2 text-foreground hover:border-accent/60 hover:text-accent",
              )}
            >
              {label}
              {p?.finished && !isNext ? (
                <span aria-hidden="true" className="absolute right-1 top-0.5 text-[0.625rem] leading-none text-success">
                  ✓
                </span>
              ) : null}
              {p && !p.finished && p.ratio > 0 ? (
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-white/15">
                  <span className="block h-full bg-accent" style={{ width: `${Math.round(p.ratio * 100)}%` }} />
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  if (ranges.length <= 1) return grid(videos);
  return (
    <div className="space-y-2">
      {ranges.map((r, i) => (
        <details key={r.label} open={i === openRange} className="group rounded-xl border border-line bg-surface/60">
          <summary className="flex h-11 cursor-pointer list-none items-center justify-between px-4 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
            Tập {r.label}
            <span aria-hidden="true" className="text-muted transition group-open:rotate-180">
              ▾
            </span>
          </summary>
          <div className="px-3 pb-3">{grid(videos.slice(r.from, r.to + 1))}</div>
        </details>
      ))}
    </div>
  );
}
