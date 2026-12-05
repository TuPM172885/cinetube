import Link from "next/link";
import type { SeriesCard as SeriesCardData } from "@/lib/series/catalog";
import MovieImage from "@/components/catalog/MovieImage";
import { Badge } from "@/components/ui/Badge";
import { SERIES_STATUS } from "@/lib/constants";

/** 16:9 card for a series: newest episode art, title, latest episode label. */
export default function SeriesCard({ series, sizes }: { series: SeriesCardData & { newCount?: number }; sizes: string }) {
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
          <Badge tone="info">AI</Badge>
          {series.status === SERIES_STATUS.COMPLETED ? <Badge tone="success">Hoàn thành</Badge> : <Badge tone="accent">Đang ra</Badge>}
          {series.ageWarning ? <Badge tone="danger">18+</Badge> : null}
        </div>
        {series.newCount ? (
          <span className="absolute right-2 top-2 rounded-full bg-red-700 px-2 py-0.5 text-caption font-bold text-white shadow-card">
            {series.newCount} tập mới
          </span>
        ) : null}
        {series.latestLabel ? (
          <span className="absolute bottom-2 left-2 rounded-md bg-accent px-1.5 py-0.5 text-caption font-bold text-accent-foreground">
            {series.latestLabel}
          </span>
        ) : null}
      </div>
      <p className="mt-2 line-clamp-2 text-sm font-semibold text-foreground group-hover:text-accent-strong">{series.title}</p>
      <p className="text-xs text-muted">{series.videoCount} video</p>
    </Link>
  );
}
