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

  const where: Prisma.MovieWhereInput = {
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q } },
            { channelTitle: { contains: q } },
            { youtubeId: q },
            { slug: { contains: q } },
          ],
        }
      : {}),
  };

  const total = await db.movie.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const movies = await db.movie.findMany({
    where,
    orderBy: { createdAt: "desc" },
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
          className="flex-1 rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:border-red-600 focus:outline-none"
        />
        <select
          name="status"
          defaultValue={status}
          className="rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-red-600 focus:outline-none"
          aria-label="Lọc trạng thái"
        >
          {STATUS_FILTERS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500">
          Tìm
        </button>
      </form>

      <p className="text-sm text-neutral-400">
        {total} phim{q && <> khớp “{q}”</>}
      </p>

      {movies.length === 0 ? (
        <p className="rounded-xl border border-dashed border-neutral-800 px-6 py-12 text-center text-neutral-400">
          Không tìm thấy phim nào.
        </p>
      ) : (
        <ul className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-900/50">
          {movies.map((m) => {
            const hidden = m.status !== MOVIE_STATUS.ACTIVE;
            const blockReason = publishBlockReason(m, region);
            const hiddenLabel = hiddenKindLabel(m);
            return (
              <li key={m.id} className="flex items-center gap-4 p-3">
                <div className="aspect-video w-28 shrink-0 overflow-hidden rounded bg-neutral-800">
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
                            ? "border-neutral-600 bg-neutral-800 text-neutral-200"
                            : "border-sky-800 bg-sky-950/50 text-sky-300")
                        }
                      >
                        {hiddenLabel}
                      </span>
                    )}
                    {blockReason && m.status !== MOVIE_STATUS.REMOVED && (
                      <span
                        title={blockReason}
                        className="inline-block shrink-0 rounded-full border border-amber-800 bg-amber-950/50 px-2 py-0.5 text-xs font-medium text-amber-300"
                      >
                        ⚠ {m.embeddable ? `Chặn tại ${region}` : "Không cho nhúng"}
                      </span>
                    )}
                    {m.status === MOVIE_STATUS.ACTIVE ? (
                      <Link href={`/movies/${m.slug}`} className="truncate font-medium text-white hover:text-red-400">
                        {m.title}
                      </Link>
                    ) : (
                      <span className="truncate font-medium text-white">{m.title}</span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-xs text-neutral-400">
                    {m.channelTitle} · {formatDuration(m.durationSec)} · {m.viewCount.toLocaleString("vi-VN")} lượt xem
                    · kiểm tra: {formatDateTime(m.lastCheckedAt)} ·{" "}
                    <a
                      href={`https://www.youtube.com/watch?v=${encodeURIComponent(m.youtubeId)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono hover:text-red-400"
                    >
                      {m.youtubeId}
                    </a>
                  </p>
                </div>
                {m.status === MOVIE_STATUS.REMOVED ? (
                  <span className="shrink-0 text-xs text-neutral-500">Đã bị gỡ trên YouTube</span>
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
        params={{ q: q || undefined, status: status || undefined }}
        page={page}
        totalPages={totalPages}
      />
    </div>
  );
}
