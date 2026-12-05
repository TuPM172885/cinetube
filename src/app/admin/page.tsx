import { Suspense } from "react";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { MOVIE_STATUS } from "@/lib/constants";
import { Card, TableSkeleton, formatDateTime } from "@/components/admin/ui";

export const metadata = { title: "Tổng quan" };

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  await requireAdmin();
  const [active, hidden, removed, sources, enabledSources, users, lastSync, lastError] = await Promise.all([
    db.movie.count({ where: { status: MOVIE_STATUS.ACTIVE } }),
    db.movie.count({ where: { status: MOVIE_STATUS.HIDDEN } }),
    db.movie.count({ where: { status: MOVIE_STATUS.REMOVED } }),
    db.source.count(),
    db.source.count({ where: { enabled: true } }),
    db.user.count(),
    db.syncLog.findFirst({ orderBy: { startedAt: "desc" }, include: { source: { select: { title: true } } } }),
    db.syncLog.findFirst({ where: { error: { not: null } }, orderBy: { startedAt: "desc" } }),
  ]);

  const stats = [
    { label: "Phim đang hiển thị", value: active, href: "/admin/movies?status=ACTIVE" },
    { label: "Phim đã ẩn / gỡ", value: hidden + removed, href: "/admin/movies?status=HIDDEN" },
    { label: "Nguồn (đang bật)", value: `${sources} (${enabledSources})`, href: "/admin/sources" },
    { label: "Người dùng", value: users },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const inner = (
            <>
              <p className="text-xs uppercase tracking-wide text-neutral-400">{s.label}</p>
              <p className="mt-2 text-3xl font-bold text-white">{s.value}</p>
            </>
          );
          const cls = "block rounded-xl border border-neutral-800 bg-neutral-900/60 p-5";
          return s.href ? (
            <Link key={s.label} href={s.href} className={`${cls} hover:border-red-700`}>
              {inner}
            </Link>
          ) : (
            <div key={s.label} className={cls}>
              {inner}
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Lần đồng bộ gần nhất">
          {lastSync ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-neutral-400">Thời điểm</dt>
              <dd className="text-white">{formatDateTime(lastSync.startedAt)}</dd>
              <dt className="text-neutral-400">Loại</dt>
              <dd className="text-white">{lastSync.kind}</dd>
              <dt className="text-neutral-400">Nguồn</dt>
              <dd className="text-white">{lastSync.source?.title ?? "—"}</dd>
              <dt className="text-neutral-400">Kết quả</dt>
              <dd className="text-white">
                +{lastSync.added} mới · {lastSync.updated} cập nhật · {lastSync.hidden} ẩn
              </dd>
              {lastSync.error && (
                <>
                  <dt className="text-neutral-400">Lỗi</dt>
                  <dd className="text-red-400">{lastSync.error}</dd>
                </>
              )}
            </dl>
          ) : (
            <p className="text-sm text-neutral-400">Chưa có lần đồng bộ nào.</p>
          )}
          <Link href="/admin/logs" className="mt-3 inline-block text-sm text-red-500 hover:text-red-400">
            Xem nhật ký →
          </Link>
        </Card>
        <Card title="Lỗi gần nhất">
          {lastError ? (
            <p className="text-sm text-red-400">
              <span className="text-neutral-400">{formatDateTime(lastError.startedAt)}:</span> {lastError.error}
            </p>
          ) : (
            <p className="text-sm text-neutral-400">Không có lỗi nào được ghi nhận.</p>
          )}
          <Link href="/admin/sources" className="mt-3 inline-block text-sm text-red-500 hover:text-red-400">
            Quản lý nguồn →
          </Link>
        </Card>
      </div>
    </div>
  );
}
