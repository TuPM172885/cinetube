import Link from "next/link";
import type { EpisodeContext } from "@/lib/series/catalog";
import { episodeLabel } from "@/lib/series/group";
import type { ProgressState } from "@/lib/user";
import { ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/Icons";
import { EpisodeItem } from "./EpisodeList";

const AROUND = 4;

/** Watch-page sidebar for a series episode: series link, prev/next, and the nearby episodes. */
export default function EpisodeRail({ ctx, progress = {} }: { ctx: EpisodeContext; progress?: Record<string, ProgressState> }) {
  const { series, nav, current } = ctx;
  const order = series.grouped.playOrder;
  const start = Math.max(0, (nav.index < 0 ? 0 : nav.index) - 1);
  const nearby = order.slice(start, start + AROUND + 1);

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <p className="text-caption font-semibold uppercase tracking-[0.2em] text-accent">Phim AI nhiều tập</p>
        <Link href={`/series/${series.slug}`} className="block text-lg font-bold leading-snug text-foreground hover:text-accent">
          {series.title}
        </Link>
        <div className="flex flex-wrap gap-1.5">
          {current ? <Badge tone="accent">{episodeLabel(current)}</Badge> : null}
          {series.isAI ? <Badge tone="info">Nội dung tạo bằng AI</Badge> : null}
          {series.ageWarning ? <Badge tone="danger">18+</Badge> : null}
        </div>
      </div>

      <div className="flex gap-2">
        {nav.prev ? (
          <ButtonLink href={`/movies/${nav.prev.slug}`} variant="outline" size="sm" className="flex-1">
            <ChevronLeftIcon width={14} height={14} />
            Tập trước
          </ButtonLink>
        ) : null}
        {nav.next ? (
          <ButtonLink href={`/movies/${nav.next.slug}`} variant="primary" size="sm" className="flex-1">
            Tập sau
            <ChevronRightIcon width={14} height={14} />
          </ButtonLink>
        ) : null}
      </div>

      {nearby.length > 0 ? (
        <ul className="space-y-2" aria-label="Các tập">
          {nearby.map((v) => (
            <li key={v.id}>
              <EpisodeItem video={v} progress={progress[v.id]} current={v.id === current?.id} />
            </li>
          ))}
        </ul>
      ) : null}
      <Link href={`/series/${series.slug}`} className="inline-block text-sm font-medium text-muted hover:text-accent">
        Xem tất cả {order.length} tập →
      </Link>
    </div>
  );
}
