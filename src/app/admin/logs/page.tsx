import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { SYNC_KIND } from "@/lib/constants";
import { Pagination, TableSkeleton, formatDateTime, parsePage } from "@/components/admin/ui";

export const metadata = { title: "Nhật ký đồng bộ" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const LOGS_PER_PAGE = 50;
const KIND_LABEL: Record<string, string> = {
  [SYNC_KIND.SOURCE]: "Đồng bộ nguồn",
  [SYNC_KIND.HEALTH_CHECK]: "Kiểm tra phim",
  [SYNC_KIND.ENRICH]: "Làm giàu dữ liệu",
  [SYNC_KIND.RSS]: "Kiểm tra RSS (tập mới)",
};

export default function AdminLogsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <Logs searchParams={searchParams} />
    </Suspense>
  );
}

function duration(start: Date, end: Date | null) {
  if (!end) return "đang chạy / dừng giữa chừng";
  const s = Math.max(0, Math.round((end.getTime() - start.getTime()) / 1000));
  return s < 60 ? `${s} giây` : `${Math.floor(s / 60)} phút ${s % 60} giây`;
}

async function Logs({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const total = await db.syncLog.count();
  const totalPages = Math.max(1, Math.ceil(total / LOGS_PER_PAGE));
  const page = Math.min(parsePage(sp.page), totalPages);
  const logs = await db.syncLog.findMany({
    orderBy: { startedAt: "desc" },
    skip: (page - 1) * LOGS_PER_PAGE,
    take: LOGS_PER_PAGE,
    include: { source: { select: { title: true } } },
  });

  if (logs.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center text-muted">
        Chưa có nhật ký đồng bộ nào.
      </p>
    );
  }

  return (
    <>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface/60 shadow-card">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase text-subtle">
            <tr>
              <th className="px-4 py-2 font-medium">Bắt đầu</th>
              <th className="px-3 py-2 font-medium">Loại</th>
              <th className="px-3 py-2 font-medium">Nguồn</th>
              <th className="px-3 py-2 font-medium">Thời gian</th>
              <th className="px-3 py-2 text-right font-medium">Mới</th>
              <th className="px-3 py-2 text-right font-medium">Cập nhật</th>
              <th className="px-3 py-2 text-right font-medium">Ẩn</th>
              <th className="px-4 py-2 font-medium">Lỗi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {logs.map((l) => (
              <tr key={l.id} className={l.error ? "bg-danger/5" : ""}>
                <td className="whitespace-nowrap px-4 py-2 text-foreground/85">{formatDateTime(l.startedAt)}</td>
                <td className="px-3 py-2 text-foreground/85">{KIND_LABEL[l.kind] ?? l.kind}</td>
                <td className="max-w-48 truncate px-3 py-2 text-foreground/85">{l.source?.title ?? "—"}</td>
                <td className="whitespace-nowrap px-3 py-2 text-muted">{duration(l.startedAt, l.finishedAt)}</td>
                <td className="px-3 py-2 text-right text-success">{l.added}</td>
                <td className="px-3 py-2 text-right text-foreground/85">{l.updated}</td>
                <td className="px-3 py-2 text-right text-warning">{l.hidden}</td>
                <td className="max-w-sm px-4 py-2 text-xs text-danger">{l.error ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/logs" params={{}} page={page} totalPages={totalPages} />
    </>
  );
}
