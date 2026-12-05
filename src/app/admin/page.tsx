import { Suspense } from "react";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { MOVIE_STATUS } from "@/lib/constants";
import { Card, TableSkeleton, formatDateTime } from "@/components/admin/ui";
import BarList from "@/components/admin/BarList";
import { StatCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { AlertIcon, FilmIcon, InfoIcon, PlayIcon } from "@/components/ui/Icons";

export const metadata = { title: "Tổng quan" };

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <Overview />
    </Suspense>
  );
}

const moreLink = "mt-4 inline-flex text-sm font-medium text-accent hover:text-accent-strong";

async function Overview() {
  await requireAdmin();
  const [active, hidden, removed, sources, enabledSources, users, lastSync, lastError, bySource] = await Promise.all([
    db.movie.count({ where: { status: MOVIE_STATUS.ACTIVE } }),
    db.movie.count({ where: { status: MOVIE_STATUS.HIDDEN } }),
    db.movie.count({ where: { status: MOVIE_STATUS.REMOVED } }),
    db.source.count(),
    db.source.count({ where: { enabled: true } }),
    db.user.count(),
    db.syncLog.findFirst({ orderBy: { startedAt: "desc" }, include: { source: { select: { title: true } } } }),
    db.syncLog.findFirst({ where: { error: { not: null } }, orderBy: { startedAt: "desc" } }),
    db.source.findMany({
      select: { title: true, enabled: true, _count: { select: { movies: { where: { status: MOVIE_STATUS.ACTIVE } } } } },
    }),
  ]);

  const sourceRows = bySource
    .map((s) => ({ label: s.enabled ? s.title : `${s.title} (đang tắt)`, value: s._count.movies }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/movies?status=ACTIVE" className="rounded-2xl transition hover:-translate-y-0.5">
          <StatCard label="Phim đang hiển thị" value={active.toLocaleString("vi-VN")} icon={<FilmIcon width={18} height={18} />} />
        </Link>
        <Link href="/admin/movies?status=HIDDEN" className="rounded-2xl transition hover:-translate-y-0.5">
          <StatCard
            label="Phim đã ẩn / gỡ"
            value={(hidden + removed).toLocaleString("vi-VN")}
            hint={`${hidden} ẩn · ${removed} gỡ`}
            icon={<InfoIcon width={18} height={18} />}
          />
        </Link>
        <Link href="/admin/sources" className="rounded-2xl transition hover:-translate-y-0.5">
          <StatCard label="Nguồn YouTube" value={sources} hint={`${enabledSources} đang bật`} icon={<PlayIcon width={18} height={18} />} />
        </Link>
        <StatCard label="Người dùng" value={users.toLocaleString("vi-VN")} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Phim đang hiển thị theo nguồn" className="lg:col-span-2">
          <BarList rows={sourceRows} unit="phim" emptyText="Chưa có nguồn nào." />
          <Link href="/admin/sources" className={moreLink}>
            Quản lý nguồn →
          </Link>
        </Card>

        <div className="space-y-4">
          <Card title="Lần đồng bộ gần nhất">
            {lastSync ? (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                <dt className="text-muted">Thời điểm</dt>
                <dd className="text-foreground">{formatDateTime(lastSync.startedAt)}</dd>
                <dt className="text-muted">Loại</dt>
                <dd>
                  <Badge tone="info">{lastSync.kind}</Badge>
                </dd>
                <dt className="text-muted">Nguồn</dt>
                <dd className="truncate text-foreground">{lastSync.source?.title ?? "—"}</dd>
                <dt className="text-muted">Kết quả</dt>
                <dd className="text-foreground">
                  +{lastSync.added} mới · {lastSync.updated} cập nhật · {lastSync.hidden} ẩn
                </dd>
                {lastSync.error && (
                  <>
                    <dt className="text-muted">Lỗi</dt>
                    <dd className="text-danger">{lastSync.error}</dd>
                  </>
                )}
              </dl>
            ) : (
              <p className="text-sm text-muted">Chưa có lần đồng bộ nào.</p>
            )}
            <Link href="/admin/logs" className={moreLink}>
              Xem nhật ký →
            </Link>
          </Card>
          <Card title="Lỗi gần nhất">
            {lastError ? (
              <p className="flex items-start gap-2 text-sm text-danger">
                <AlertIcon width={16} height={16} className="mt-0.5 shrink-0" />
                <span>
                  <span className="text-muted">{formatDateTime(lastError.startedAt)}:</span> {lastError.error}
                </span>
              </p>
            ) : (
              <p className="text-sm text-success">Không có lỗi nào được ghi nhận.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
