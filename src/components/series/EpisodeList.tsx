import Link from "next/link";
import type { GroupedSeries, EpisodeVideo } from "@/lib/series/group";
import { episodeLabel } from "@/lib/series/group";
import type { ProgressState } from "@/lib/user";
import { formatDuration } from "@/lib/format";
import MovieImage from "@/components/catalog/MovieImage";
import { chipClasses } from "@/components/ui/Badge";
import { CheckIcon } from "@/components/ui/Icons";
import { cx } from "@/components/ui/cx";
import EpisodeNumberGrid from "./EpisodeNumberGrid";

/** Seasons longer than this always use the compact number grid; shorter ones use cards from sm up. */
const CARD_LIMIT = 12;

/**
 * Season jump links (sticky while scrolling) + each season's episodes, then full-season videos and
 * compilations. Phones get the compact number grid; highlightId marks the episode to watch next.
 * Server-rendered, no JS.
 */
export default function EpisodeList({
  grouped,
  progress = {},
  currentId,
  highlightId,
}: {
  grouped: GroupedSeries;
  progress?: Record<string, ProgressState>;
  currentId?: string;
  highlightId?: string;
}) {
  const seasons = grouped.seasons;
  const highlightSeason = seasons.find((s) => s.episodes.some((e) => e.primary.id === highlightId))?.season;
  return (
    <div className="space-y-8">
      {seasons.length > 1 ? (
        <nav
          aria-label="Chọn mùa"
          className="scrollbar-none sticky top-[calc(4rem+env(safe-area-inset-top))] z-20 -mx-4 flex gap-2 overflow-x-auto border-b border-line bg-background/90 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6 lg:mx-0 lg:rounded-xl lg:border lg:px-3"
        >
          {seasons.map((s) => (
            <a
              key={s.season}
              href={`#mua-${s.season}`}
              aria-current={s.season === highlightSeason ? "true" : undefined}
              className={chipClasses(s.season === highlightSeason)}
            >
              Mùa {s.season}
            </a>
          ))}
          {grouped.compilations.length > 0 ? (
            <a href="#xem-lien-mach" className={chipClasses(false)}>
              Xem liền mạch
            </a>
          ) : null}
        </nav>
      ) : null}

      {seasons.map((s) => (
        <section key={s.season} id={`mua-${s.season}`} aria-labelledby={`mua-${s.season}-title`} className="scroll-mt-32 space-y-3">
          <h3 id={`mua-${s.season}-title`} className="text-lg font-bold text-foreground">
            Mùa {s.season}
            <span className="ml-2 text-sm font-normal text-muted">
              {s.episodes.length > 0 ? `${s.episodes.length} tập` : "trọn mùa"}
            </span>
          </h3>
          {s.episodes.length > 0 ? (
            <div className={s.episodes.length > CARD_LIMIT ? "" : "sm:hidden"}>
              <EpisodeNumberGrid videos={s.episodes.map((e) => e.primary)} progress={progress} highlightId={highlightId} />
            </div>
          ) : null}
          {s.episodes.length === 0 || s.episodes.length <= CARD_LIMIT ? (
            <ul className={cx("grid gap-3 sm:grid-cols-2 lg:grid-cols-3", s.episodes.length > 0 && "max-sm:hidden")}>
              {(s.episodes.length > 0 ? s.episodes.map((e) => e.primary) : s.full.slice(0, 1)).map((v) => (
                <li key={v.id}>
                  <EpisodeItem video={v} progress={progress[v.id]} current={v.id === currentId} />
                </li>
              ))}
            </ul>
          ) : null}
          {s.episodes.length > 0 && s.full.length > 0 ? (
            <p className="text-sm text-muted">
              Có bản trọn mùa:{" "}
              <Link href={`/movies/${s.full[0].slug}`} className="font-medium text-foreground underline underline-offset-2 hover:text-accent">
                {episodeLabel(s.full[0])} ({formatDuration(s.full[0].durationSec)})
              </Link>
            </p>
          ) : null}
        </section>
      ))}

      {grouped.compilations.length > 0 ? (
        <section id="xem-lien-mach" aria-labelledby="xem-lien-mach-title" className="scroll-mt-32 space-y-3">
          <h3 id="xem-lien-mach-title" className="text-lg font-bold text-foreground">
            Xem liền mạch
            <span className="ml-2 text-sm font-normal text-muted">bản gộp nhiều mùa / nhiều tập</span>
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {grouped.compilations.map((v) => (
              <li key={v.id}>
                <EpisodeItem video={v} progress={progress[v.id]} current={v.id === currentId} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

export function EpisodeItem({ video, progress, current = false }: { video: EpisodeVideo; progress?: ProgressState; current?: boolean }) {
  return (
    <Link
      href={`/movies/${video.slug}`}
      aria-current={current ? "page" : undefined}
      className={cx(
        "group flex gap-3 rounded-xl p-1.5 transition hover:bg-white/5 active:bg-white/10",
        current && "bg-accent/10 ring-1 ring-accent/50",
      )}
    >
      <div className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg bg-surface-2 ring-1 ring-line">
        <MovieImage src={video.thumbnailUrl} alt="" sizes="144px" className="object-cover" />
        <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 text-caption font-semibold text-foreground">
          {formatDuration(video.durationSec)}
        </span>
        {progress && !progress.finished && progress.ratio > 0 ? (
          <span className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
            <span className="block h-full bg-accent" style={{ width: `${Math.round(progress.ratio * 100)}%` }} />
          </span>
        ) : null}
      </div>
      <div className="min-w-0 py-0.5">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground group-hover:text-accent-strong">
          {episodeLabel(video)}
          {progress?.finished ? (
            <span className="inline-flex items-center gap-0.5 text-caption font-medium text-success">
              <CheckIcon width={12} height={12} /> Đã xem
            </span>
          ) : null}
          {current ? <span className="text-caption font-medium text-accent">Đang xem</span> : null}
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs text-muted">{video.channelTitle}</p>
      </div>
    </Link>
  );
}
