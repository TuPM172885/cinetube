import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after, connection } from "next/server";
import { cachedSeriesBySlug } from "@/lib/catalog-cache";
import { episodeLabel } from "@/lib/series/group";
import { getCurrentUser } from "@/lib/auth/session";
import { getProgressMap } from "@/lib/user";
import { truncate } from "@/lib/format";
import { SERIES_STATUS } from "@/lib/constants";
import { isFollowing, markSeriesSeen } from "@/lib/series/follow";
import { vapidPublicKey } from "@/lib/push";
import { formatNextRelease, guessSchedule } from "@/lib/series/schedule";
import EpisodeList from "@/components/series/EpisodeList";
import FollowButton from "@/components/series/FollowButton";
import MovieImage from "@/components/catalog/MovieImage";
import { Badge } from "@/components/ui/Badge";
import { cx } from "@/components/ui/cx";
import { tagToneClass } from "@/components/series/SeriesCard";
import { TAG_BY_SLUG } from "@/lib/series/tags";
import { ButtonLink } from "@/components/ui/Button";
import { PlayIcon } from "@/components/ui/Icons";
import { Skeleton } from "@/components/ui/Skeleton";

export async function generateMetadata({ params }: PageProps<"/series/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const series = await cachedSeriesBySlug(slug);
  if (!series) return { title: "Không tìm thấy phim" };
  const description =
    truncate(series.description, 160) || `Xem ${series.title} đủ tập, đúng thứ tự — phim hoạt hình AI nhiều tập.`;
  const image = series.posterUrl || series.grouped.playOrder.at(-1)?.thumbnailUrl;
  return {
    title: series.title,
    description,
    alternates: { canonical: `/series/${series.slug}` },
    openGraph: { type: "video.tv_show", title: series.title, description, images: image ? [{ url: image, alt: series.title }] : undefined },
  };
}

export default function SeriesPage({ params }: PageProps<"/series/[slug]">) {
  return (
    <Suspense
      fallback={
        <div role="status" className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          <span className="sr-only">Đang tải phim…</span>
          <Skeleton className="h-56 w-full rounded-3xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      }
    >
      <SeriesDetailView params={params} />
    </Suspense>
  );
}

async function SeriesDetailView({ params }: { params: PageProps<"/series/[slug]">["params"] }) {
  const { slug } = await params;
  const series = await cachedSeriesBySlug(slug);
  if (!series) notFound();

  const user = await getCurrentUser();
  const [progress, following] = user
    ? await Promise.all([getProgressMap(user.id, series.videos.map((v) => v.id)), isFollowing(user.id, series.id)])
    : [{}, false];
  // Opening the series page clears its "N tập mới" badge (after the response is sent).
  if (user && following) after(() => markSeriesSeen(user.id, series.id));
  const order = series.grouped.playOrder;
  // "Continue": the first episode in viewing order the user has not finished (after one they started or finished).
  const touched = order.findLastIndex((v) => progress[v.id]);
  const resume =
    touched >= 0 ? (progress[order[touched].id]?.finished ? order[touched + 1] : order[touched]) ?? null : order[0] ?? null;
  // The series itself is cached and a guest has no session query, so wait for the real request before reading
  // the clock (otherwise prefetch prerendering reaches `new Date()`).
  await connection();
  const schedule = series.status === SERIES_STATUS.ONGOING ? guessSchedule(series.videos, new Date()) : null;
  const art = series.posterUrl || order.at(-1)?.thumbnailUrl || series.videos[0]?.thumbnailUrl;

  return (
    <div className="space-y-8 pb-6">
      <section aria-labelledby="series-title" className="relative isolate overflow-hidden border-b border-line">
        {/* Blurred backdrop: same `sizes` as the poster below, so both use one download. It covers the
            whole header, so Chrome counts it as the LCP image: load it eagerly, never lazy/low. */}
        {art ? <MovieImage src={art} alt="" sizes="(min-width: 768px) 448px, 100vw" eager className="-z-10 scale-110 object-cover opacity-30 blur-2xl" /> : null}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-background/30 via-background/70 to-background" />
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-end lg:px-8">
          {art ? (
            <div className="relative aspect-video w-full max-w-md shrink-0 overflow-hidden rounded-2xl shadow-card ring-1 ring-line">
              <MovieImage src={art} alt="" sizes="(min-width: 768px) 448px, 100vw" eager className="object-cover" />
            </div>
          ) : null}
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {series.isAI ? <Badge tone="info">Nội dung tạo bằng AI</Badge> : null}
              {series.status === SERIES_STATUS.COMPLETED ? <Badge tone="success">Hoàn thành</Badge> : <Badge tone="accent">Đang ra</Badge>}
              {series.ageWarning ? <Badge tone="danger">18+ — cân nhắc trước khi xem</Badge> : null}
            </div>
            <h1 id="series-title" className="text-title font-extrabold text-foreground">
              {series.title}
            </h1>
            {series.tags.length > 0 ? (
              <ul aria-label="Thể loại" className="flex flex-wrap gap-1.5">
                {series.tags.map((slug) => {
                  const t = TAG_BY_SLUG.get(slug)!;
                  return (
                    <li key={slug}>
                      <Link
                        href={`/?tag=${slug}#tat-ca`}
                        className={cx("inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium transition hover:brightness-125", tagToneClass(t.group))}
                      >
                        {t.name}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
            <p className="text-sm text-muted">
              {series.grouped.seasons.length > 0 ? `${series.grouped.seasons.length} mùa · ` : ""}
              {order.length} phần xem theo thứ tự
              {series.grouped.compilations.length > 0 ? ` · ${series.grouped.compilations.length} bản gộp` : ""}
            </p>
            {schedule ? (
              <p className="text-sm text-muted">
                <span className="font-semibold text-foreground">Lịch ra tập (ước tính):</span> {schedule.rhythm}
                {schedule.hour !== null ? `, khoảng ${schedule.hour}h` : ""}
                {schedule.perRelease > 1 ? `, mỗi lần ${schedule.perRelease} tập` : ""}
                {schedule.next ? (
                  <>
                    {" · "}
                    {schedule.overdue ? "Tập tiếp theo có thể ra bất cứ lúc nào" : `Tập tiếp theo: ${formatNextRelease(schedule.next, schedule.hour)}`}
                  </>
                ) : null}
              </p>
            ) : null}
            {series.description ? <p className="prose-read whitespace-pre-line">{series.description}</p> : null}
            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap">
              {resume ? (
                <>
                  <ButtonLink href={`/movies/${resume.slug}`} size="lg">
                    <PlayIcon width={18} height={18} />
                    {touched >= 0 ? "Xem tiếp" : "Xem từ đầu"}: {episodeLabel(resume)}
                  </ButtonLink>
                  {touched >= 0 && order[0] && order[0].id !== resume.id ? (
                    <ButtonLink href={`/movies/${order[0].slug}`} size="lg" variant="outline">
                      Xem từ đầu
                    </ButtonLink>
                  ) : null}
                </>
              ) : null}
              <FollowButton
                seriesId={series.id}
                initialFollowing={following}
                loggedIn={Boolean(user)}
                vapidPublicKey={vapidPublicKey()}
              />
              {resume ? (
                <ButtonLink href="#chon-tap" size="lg" variant="ghost">
                  Chọn tập
                </ButtonLink>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        <section id="chon-tap" aria-labelledby="episodes-title" className="scroll-mt-20 space-y-4">
          <h2 id="episodes-title" className="text-xl font-bold text-foreground">
            Danh sách tập
          </h2>
          {series.videos.length > 0 ? (
            <EpisodeList grouped={series.grouped} progress={progress} highlightId={resume?.id} />
          ) : (
            <p className="text-sm text-muted">Chưa có tập nào được duyệt.</p>
          )}
        </section>

        {series.channels.length > 0 ? (
          <section aria-labelledby="channels-title" className="space-y-2">
            <h2 id="channels-title" className="text-base font-semibold text-foreground">
              Kênh đăng tải
            </h2>
            <ul className="flex flex-wrap gap-2 text-sm">
              {series.channels.map((c) => (
                <li key={c.channelId}>
                  <a
                    href={`https://www.youtube.com/channel/${encodeURIComponent(c.channelId)}?sub_confirmation=1`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-white/5 px-3 py-1 text-foreground/85 hover:border-accent/60 hover:text-accent"
                  >
                    {c.channelTitle} · {c.count} video
                    <span className="sr-only">(đăng ký kênh, mở thẻ mới)</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted">
              Video thuộc quyền sở hữu của kênh đăng tải; CineTube chỉ nhúng trình phát YouTube.{" "}
              <Link href="/ban-quyen" className="underline underline-offset-2 hover:text-accent">
                Chính sách bản quyền
              </Link>
            </p>
          </section>
        ) : null}
      </div>
    </div>
  );
}
