import { Suspense } from "react";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { MOVIE_STATUS, SERIES_MATCH, SERIES_STATUS, SOURCE_KIND } from "@/lib/constants";
import SeriesForm from "@/components/admin/SeriesForm";
import { Card, TableSkeleton, formatDateTime } from "@/components/admin/ui";
import { Badge } from "@/components/ui/Badge";

export const metadata = { title: "Phim AI" };

export default function AdminSeriesPage() {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <SeriesAdmin />
    </Suspense>
  );
}

async function SeriesAdmin() {
  await requireAdmin();
  const [series, confirmed, pending, waiting] = await Promise.all([
    db.series.findMany({
      orderBy: { updatedAt: "desc" },
      select: { id: true, slug: true, title: true, status: true, hiddenByAdmin: true, ageWarning: true, updatedAt: true },
    }),
    db.movie.groupBy({
      by: ["seriesId"],
      where: { seriesMatch: SERIES_MATCH.CONFIRMED, status: MOVIE_STATUS.ACTIVE, seriesId: { not: null } },
      _count: { _all: true },
    }),
    db.movie.groupBy({
      by: ["seriesId"],
      where: { seriesMatch: SERIES_MATCH.AUTO, seriesId: { not: null } },
      _count: { _all: true },
    }),
    db.movie.count({
      where: { source: { kind: SOURCE_KIND.AI_SERIES }, OR: [{ seriesMatch: null }, { seriesMatch: SERIES_MATCH.AUTO }] },
    }),
  ]);
  const countOf = (rows: typeof confirmed, id: string) => rows.find((r) => r.seriesId === id)?._count._all ?? 0;

  return (
    <div className="space-y-6">
      <Card title="Hàng chờ duyệt">
        <p className="text-sm text-foreground/85">
          {waiting} video phim AI chưa duyệt.{" "}
          <Link href="/admin/series/review" className="font-semibold text-accent hover:underline">
            Mở hàng chờ duyệt →
          </Link>
        </p>
      </Card>

      <Card title="Tạo bộ phim">
        <SeriesForm />
      </Card>

      <Card title={`Bộ phim (${series.length})`}>
        {series.length === 0 ? (
          <p className="text-sm text-muted">Chưa có bộ phim nào.</p>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-subtle">
                <tr>
                  <th className="px-5 py-2 font-medium">Bộ phim</th>
                  <th className="px-3 py-2 font-medium">Đã duyệt</th>
                  <th className="px-3 py-2 font-medium">Chờ duyệt</th>
                  <th className="px-3 py-2 font-medium">Trạng thái</th>
                  <th className="px-5 py-2 font-medium">Cập nhật</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {series.map((s) => (
                  <tr key={s.id} className={s.hiddenByAdmin ? "opacity-60" : ""}>
                    <td className="px-5 py-3">
                      <Link href={`/admin/series/${s.id}`} className="font-medium text-foreground hover:text-accent">
                        {s.title}
                      </Link>
                      <p className="font-mono text-xs text-subtle">/series/{s.slug}</p>
                    </td>
                    <td className="px-3 py-3 text-foreground/85">{countOf(confirmed, s.id)}</td>
                    <td className="px-3 py-3">
                      {countOf(pending, s.id) > 0 ? (
                        <Link href={`/admin/series/review?series=${s.id}`} className="text-accent hover:underline">
                          {countOf(pending, s.id)}
                        </Link>
                      ) : (
                        <span className="text-muted">0</span>
                      )}
                    </td>
                    <td className="space-x-1 px-3 py-3">
                      {s.hiddenByAdmin ? <Badge tone="danger">Đã gỡ</Badge> : null}
                      {s.status === SERIES_STATUS.COMPLETED ? <Badge tone="success">Hoàn thành</Badge> : <Badge tone="accent">Đang ra</Badge>}
                      {s.ageWarning ? <Badge tone="danger">18+</Badge> : null}
                    </td>
                    <td className="px-5 py-3 text-foreground/85">{formatDateTime(s.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
