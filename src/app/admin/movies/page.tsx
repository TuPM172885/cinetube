import { Suspense } from "react";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { MOVIE_STATUS, PAGE_SIZE } from "@/lib/constants";
import { env } from "@/lib/env";
import MovieStatusButton from "@/components/admin/MovieStatusButton";
import { hiddenKindLabel, publishBlockReason } from "@/components/admin/movie-rules";
import {
  Pagination,
  StatusBadge,
  TableSkeleton,
  firstParam,
  formatDateTime,
  formatDuration,
  parsePage,
} from "@/components/admin/ui";

export const metadata = { title: "Phim" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const STATUS_FILTERS = [
  { value: "", label: "Tất cả" },
  { value: MOVIE_STATUS.ACTIVE, label: "Hiển thị" },
  { value: MOVIE_STATUS.HIDDEN, label: "Đã ẩn" },
  { value: MOVIE_STATUS.REMOVED, label: "Đã gỡ" },
];

const SORTS = {
  new: { label: "Mới thêm", orderBy: [{ createdAt: "desc" }, { id: "asc" }] },
  views: { label: "Xem nhiều", orderBy: [{ viewCount: "desc" }, { id: "asc" }] },
  title: { label: "Tên A→Z", orderBy: [{ title: "asc" }, { id: "asc" }] },
  checked: { label: "Kiểm tra lâu nhất", orderBy: [{ lastCheckedAt: "asc" }, { id: "asc" }] },
} satisfies Record<string, { label: string; orderBy: Prisma.MovieOrderByWithRelationInput[] }>;
type SortKey = keyof typeof SORTS;
const isSortKey = (v: string): v is SortKey => Object.hasOwn(SORTS, v);

export default function AdminMoviesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <Movies searchParams={searchParams} />
    </Suspense>
  );
}

async function Movies({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = firstParam(sp.q).slice(0, 100);
  const statusParam = firstParam(sp.status);
  const status = STATUS_FILTERS.some((s) => s.value && s.value === statusParam) ? statusParam : "";
  const requestedPage = parsePage(sp.page);
  const sortParam = firstParam(sp.sort);
  const sort: SortKey = isSortKey(sortParam) ? sortParam : "new";

  const where: Prisma.MovieWhereInput = {
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { channelTitle: { contains: q, mode: "insensitive" } },
            { youtubeId: q },
            { slug: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const total = await db.movie.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const movies = await db.movie.findMany({
    where,
    orderBy: SORTS[sort].orderBy,
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      slug: true,
      title: true,
      thumbnailUrl: true,
      youtubeId: true,
      channelTitle: true,
      durationSec: true,
      viewCount: true,
      status: true,
      hiddenByAdmin: true,
      embeddable: true,
      blockedRegions: true,
      lastCheckedAt: true,
    },
  });
  const region = env.APP_REGION.toUpperCase();

  return (
    <div className="space-y-4">
      <form method="get" className="flex flex-col gap-2 sm:flex-row" role="search">
        <input
          name="q"
          defaultValue={q}
          placeholder="Tìm theo tiêu đề, kênh, slug hoặc YouTube ID…"
          className="h-11 flex-1 rounded-xl border border-line bg-surface px-3.5 text-sm text-foreground placeholder:text-subtle hover:border-line-strong focus-visible:border-accent"
        />
        <select
          name="status"
          defaultValue={status}
          className="h-11 rounded-xl border border-line bg-surface px-3.5 text-sm text-foreground hover:border-line-strong focus-visible:border-accent"
          aria-label="Lọc trạng thái"
        >
          {STATUS_FILTERS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          name="sort"
          defaultValue={sort}
          className="h-11 rounded-xl border border-line bg-surface px-3.5 text-sm text-foreground hover:border-line-strong focus-visible:border-accent"
          aria-label="Sắp xếp"
        >
          {(Object.keys(SORTS) as SortKey[]).map((k) => (
            <option key={k} value={k}>
              {SORTS[k].label}
            </option>
          ))}
        </select>
        <button type="submit" className="h-11 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground transition hover:bg-accent-strong">
          Tìm
        </button>
      </form>

      <p className="text-sm text-muted">
        {total} phim{q && <> khớp “{q}”</>}
      </p>

      {movies.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center text-muted">
          Không tìm thấy phim nào.
        </p>
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface/60 shadow-card">
          {movies.map((m) => {
            const hidden = m.status !== MOVIE_STATUS.ACTIVE;
            const blockReason = publishBlockReason(m, region);
            const hiddenLabel = hiddenKindLabel(m);
            return (
              <li key={m.id} className="flex items-center gap-4 p-3">
                <div className="aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-surface-2 ring-1 ring-line">
                  {/* eslint-disable-next-line @next/next/no-img-element -- remote YouTube thumbnail; image host config is owned by another module */}
                  <img src={m.thumbnailUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={m.status} />
                    {hiddenLabel && (
                      <span
                        className={
                          "inline-block shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium " +
                          (m.hiddenByAdmin
                            ? "border-line bg-white/5 text-foreground/80"
                            : "border-info/30 bg-info/15 text-info")
                        }
                      >
                        {hiddenLabel}
                      </span>
                    )}
                    {blockReason && m.status !== MOVIE_STATUS.REMOVED && (
                      <span
                        title={blockReason}
                        className="inline-block shrink-0 rounded-full border border-warning/30 bg-warning/15 px-2 py-0.5 text-xs font-medium text-warning"
                      >
                        ⚠ {m.embeddable ? `Chặn tại ${region}` : "Không cho nhúng"}
                      </span>
                    )}
                    {m.status === MOVIE_STATUS.ACTIVE ? (
                      <Link href={`/movies/${m.slug}`} className="truncate font-medium text-foreground hover:text-accent">
                        {m.title}
                      </Link>
                    ) : (
                      <span className="truncate font-medium text-foreground">{m.title}</span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-xs text-muted">
                    {m.channelTitle} · {formatDuration(m.durationSec)} · {m.viewCount.toLocaleString("vi-VN")} lượt xem
                    · kiểm tra: {formatDateTime(m.lastCheckedAt)} ·{" "}
                    <a
                      href={`https://www.youtube.com/watch?v=${encodeURIComponent(m.youtubeId)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono hover:text-accent"
                    >
                      {m.youtubeId}
                    </a>
                  </p>
                </div>
                {m.status === MOVIE_STATUS.REMOVED ? (
                  <span className="shrink-0 text-xs text-subtle">Đã bị gỡ trên YouTube</span>
                ) : (
                  <MovieStatusButton movieId={m.id} hidden={hidden} blockReason={blockReason} />
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Pagination
        basePath="/admin/movies"
        params={{ q: q || undefined, status: status || undefined, sort: sort === "new" ? undefined : sort }}
        page={page}
        totalPages={totalPages}
      />
    </div>
  );
}
