import Link from "next/link";
import type { SeriesIndexItem } from "@/lib/series/browse";
import { TAG_BY_SLUG } from "@/lib/series/tags";
import { formatDuration, formatViews } from "@/lib/format";
import MovieImage from "@/components/catalog/MovieImage";
import { ButtonLink } from "@/components/ui/Button";
import { cx } from "@/components/ui/cx";
import { PlayIcon } from "@/components/ui/Icons";
import { tagToneClass } from "./SeriesCard";

/** One home hero slide for a series (server-rendered; HeroCarousel handles visibility). Shorter than the film hero. */
export default function SeriesHeroSlide({ series, eager = false }: { series: SeriesIndexItem; eager?: boolean }) {
  const meta = [
    series.format === "full" ? "Trọn bộ" : series.latestLabel,
    formatDuration(series.totalSec),
    `${series.videoCount} video`,
    formatViews(series.views),
  ].filter(Boolean);
  const tags = series.tags.slice(0, 4).map((s) => TAG_BY_SLUG.get(s)!);

  return (
    <div className="relative isolate">
      <div className="absolute inset-0 -z-10">
        {/* Only the first slide competes for bandwidth; the hidden ones load at low priority. */}
        <MovieImage src={series.imageUrl} alt="" sizes="100vw" eager={eager} lowPriority={!eager} className="object-cover object-[center_30%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/75 to-background/5" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-background/50" />
      </div>

      <div className="mx-auto flex min-h-[52svh] max-w-7xl flex-col justify-end gap-3 px-4 pb-14 pt-28 sm:px-6 md:min-h-[56vh] lg:px-8">
        <p className="text-caption font-semibold uppercase tracking-[0.25em] text-accent">Nổi bật</p>
        <h2 className="line-clamp-2 max-w-3xl text-title font-extrabold text-foreground drop-shadow-lg sm:text-display">{series.title}</h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-foreground/80">
          {meta.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
        {tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <Link
                key={t.slug}
                href={`/?tag=${t.slug}#tat-ca`}
                className={cx("rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur transition hover:brightness-125", tagToneClass(t.group))}
              >
                {t.name}
              </Link>
            ))}
          </div>
        ) : null}
        <div className="mt-2 flex flex-wrap gap-3">
          <ButtonLink href={`/series/${series.slug}`} size="lg" icon={<PlayIcon width={18} height={18} />}>
            Xem ngay
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
