import Link from "next/link";
import type { SeriesCard as SeriesCardData } from "@/lib/series/catalog";
import type { SeriesFormat } from "@/lib/series/browse";
import { cardTags } from "@/lib/series/tags";
import { TAG_GROUP } from "@/lib/constants";
import { formatDuration } from "@/lib/format";
import MovieImage from "@/components/catalog/MovieImage";
import { Badge } from "@/components/ui/Badge";
import { cx } from "@/components/ui/cx";
import { SERIES_STATUS } from "@/lib/constants";

export type SeriesCardProps = SeriesCardData & {
  newCount?: number;
  /** Home catalog extras (series/browse): shown when present. */
  format?: SeriesFormat;
  totalSec?: number;
  tags?: string[];
};

/** Label pill colours: settings violet, motifs teal (same in the filter bar). */
export function tagToneClass(group: string): string {
  return group === TAG_GROUP.WORLD
    ? "border-violet-400/25 bg-violet-400/10 text-violet-200"
    : "border-teal-400/25 bg-teal-400/10 text-teal-200";
}

/** 16:9 card for a series: newest episode art, title, latest episode label, up to two labels. */
export default function SeriesCard({ series, sizes }: { series: SeriesCardProps; sizes: string }) {
  const corner = series.format === "full" ? "Trọn bộ" : series.latestLabel;
  const meta = [`${series.videoCount} video`, formatDuration(series.totalSec)].filter(Boolean).join(" · ");
  const labels = series.tags ? cardTags(series.tags) : [];
  return (
    <Link href={`/series/${series.slug}`} className="group block rounded-xl transition active:scale-[0.97]">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-surface-2 shadow-card ring-1 ring-line transition group-hover:ring-accent/60">
        {series.imageUrl ? (
          <MovieImage
            src={series.imageUrl}
            alt=""
            sizes={sizes}
            className="object-cover transition-transform duration-500 ease-cinema group-hover:scale-105"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
        <div className="absolute left-2 top-2 flex gap-1.5">
          {series.status === SERIES_STATUS.COMPLETED ? <Badge tone="success">Hoàn thành</Badge> : null}
          {series.ageWarning ? <Badge tone="danger">18+</Badge> : null}
        </div>
        {series.newCount ? (
          <span className="absolute right-2 top-2 rounded-full bg-red-700 px-2 py-0.5 text-caption font-bold text-white shadow-card">
            {series.newCount} tập mới
          </span>
        ) : null}
        {corner ? (
          <span
            className={cx(
              "absolute bottom-2 left-2 rounded-md px-1.5 py-0.5 text-caption font-bold",
              series.format === "full" ? "bg-white/90 text-black" : "bg-accent text-accent-foreground",
            )}
          >
            {corner}
          </span>
        ) : null}
      </div>
      <p className="mt-2 line-clamp-2 text-sm font-semibold text-foreground group-hover:text-accent-strong">{series.title}</p>
      <p className="text-xs text-muted">{meta}</p>
      {labels.length > 0 ? (
        <p className="mt-1.5 flex flex-wrap gap-1">
          {labels.map((t) => (
            <span key={t.slug} className={cx("rounded-full border px-2 py-px text-[0.6875rem] font-medium", tagToneClass(t.group))}>
              {t.name}
            </span>
          ))}
        </p>
      ) : null}
    </Link>
  );
}
