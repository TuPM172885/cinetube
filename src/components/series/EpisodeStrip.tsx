import Link from "next/link";
import type { EpisodeContext } from "@/lib/series/catalog";
import type { ProgressState } from "@/lib/user";
import { ButtonLink } from "@/components/ui/Button";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/Icons";
import { cx } from "@/components/ui/cx";
import { episodeWindow, shortEpisodeLabel } from "./episode-ui";

/**
 * Phone/tablet episode controls placed right under the player (< lg): series link, big prev/next
 * buttons in thumb reach, and a swipeable strip of nearby episodes. Desktop uses <EpisodeRail>.
 */
export default function EpisodeStrip({ ctx, progress = {} }: { ctx: EpisodeContext; progress?: Record<string, ProgressState> }) {
  const { series, nav, current, label } = ctx;
  const order = series.grouped.playOrder;
  const nearby = episodeWindow(order, nav.index, 1, 13);

  return (
    <nav aria-label="Chọn tập" className="space-y-3 lg:hidden">
      <div className="flex items-baseline justify-between gap-3">
        <Link href={`/series/${series.slug}`} className="min-w-0 truncate font-bold text-foreground hover:text-accent">
          {series.title}
        </Link>
        <Link href={`/series/${series.slug}#chon-tap`} className="shrink-0 text-sm font-medium text-accent">
          {order.length} tập →
        </Link>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        {nav.prev ? (
          <ButtonLink href={`/movies/${nav.prev.slug}`} variant="secondary" aria-label={`Tập trước: ${shortEpisodeLabel(nav.prev)}`}>
            <ChevronLeftIcon width={18} height={18} />
            Trước
          </ButtonLink>
        ) : (
          <span />
        )}
        <span className="px-1 text-center text-sm font-semibold tabular-nums text-foreground">{current ? shortEpisodeLabel(current) : label}</span>
        {nav.next ? (
          <ButtonLink href={`/movies/${nav.next.slug}`} variant="primary" aria-label={`Tập sau: ${shortEpisodeLabel(nav.next)}`}>
            Sau
            <ChevronRightIcon width={18} height={18} />
          </ButtonLink>
        ) : (
          <span />
        )}
      </div>

      {nearby.length > 1 ? (
        <ul className="scrollbar-none -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6" aria-label="Các tập gần đây">
          {nearby.map((v) => {
            const p = progress[v.id];
            const isCurrent = v.id === current?.id;
            return (
              <li key={v.id} className="snap-start">
                <Link
                  href={`/movies/${v.slug}`}
                  aria-current={isCurrent ? "page" : undefined}
                  className={cx(
                    "relative flex h-11 min-w-[4.5rem] items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-xl border px-3 text-sm font-semibold tabular-nums transition",
                    isCurrent
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line bg-surface text-foreground/85 active:scale-95",
                  )}
                >
                  {p?.finished && !isCurrent ? <>
                      <CheckIcon width={14} height={14} className="text-success" />
                      <span className="sr-only">Đã xem:</span>
                    </> : null}
                  {shortEpisodeLabel(v)}
                  {p && !p.finished && p.ratio > 0 ? (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-white/15">
                      <span className="block h-full bg-accent" style={{ width: `${Math.round(p.ratio * 100)}%` }} />
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </nav>
  );
}
