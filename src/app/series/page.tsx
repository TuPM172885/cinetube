import { Suspense } from "react";
import type { Metadata } from "next";
import { cachedListSeries } from "@/lib/catalog-cache";
import { SERIES_STATUS } from "@/lib/constants";
import SeriesCard from "@/components/series/SeriesCard";
import Pagination from "@/components/catalog/Pagination";
import EmptyState from "@/components/ui/EmptyState";
import { ChipLink } from "@/components/ui/Badge";
import { CardGridSkeleton, Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Phim AI nhiều tập",
  description: "Theo dõi các bộ phim hoạt hình AI nhiều tập, xếp đúng thứ tự mùa và tập, gom từ nhiều kênh YouTube.",
  alternates: { canonical: "/series" },
};

const FILTERS = [
  { value: "", label: "Tất cả" },
  { value: SERIES_STATUS.ONGOING, label: "Đang ra" },
  { value: SERIES_STATUS.COMPLETED, label: "Hoàn thành" },
];

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

function hrefFor(status: string, page = 1): string {
  const q = new URLSearchParams();
  if (status) q.set("status", status);
  if (page > 1) q.set("page", String(page));
  const s = q.toString();
  return s ? `/series?${s}` : "/series";
}

export default function SeriesIndexPage({ searchParams }: PageProps<"/series">) {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <p className="text-caption font-semibold uppercase tracking-[0.2em] text-accent">Phim AI</p>
        <h1 className="text-title font-extrabold text-foreground">Phim AI nhiều tập</h1>
        <p className="max-w-2xl text-sm text-muted">
          Các bộ phim hoạt hình tạo bằng AI, gom tập từ nhiều kênh YouTube và xếp đúng thứ tự để bạn xem liền mạch. Video
          được phát bằng trình phát YouTube của kênh đăng tải.
        </p>
      </header>
      <Suspense
        fallback={
          <div role="status" className="space-y-6">
            <span className="sr-only">Đang tải danh sách phim…</span>
            <Skeleton className="h-8 w-64" />
            <CardGridSkeleton />
          </div>
        }
      >
        <SeriesGrid searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SeriesGrid({ searchParams }: Pick<PageProps<"/series">, "searchParams">) {
  const raw = await searchParams;
  const status = FILTERS.some((f) => f.value === first(raw.status)) ? first(raw.status) : "";
  const page = Math.max(1, Number.parseInt(first(raw.page), 10) || 1);
  const result = await cachedListSeries({ status, page });

  return (
    <div className="space-y-6">
      <nav aria-label="Lọc theo trạng thái" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <ChipLink key={f.value || "all"} href={hrefFor(f.value)} active={f.value === status}>
            {f.label}
          </ChipLink>
        ))}
      </nav>

      {result.series.length === 0 ? (
        <EmptyState title="Chưa có bộ phim nào">Các bộ phim sẽ xuất hiện ở đây sau khi quản trị viên duyệt tập.</EmptyState>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
          {result.series.map((s) => (
            <li key={s.id}>
              <SeriesCard series={s} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw" />
            </li>
          ))}
        </ul>
      )}

      {result.pageCount > 1 ? (
        <Pagination page={result.page} pageCount={result.pageCount} hrefFor={(p) => hrefFor(status, p)} />
      ) : null}
    </div>
  );
}
