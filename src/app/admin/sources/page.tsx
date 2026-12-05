import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { SOURCE_TYPE } from "@/lib/constants";
import { toggleSourceAction } from "../actions";
import AddSourceForm from "@/components/admin/AddSourceForm";
import SyncButton from "@/components/admin/SyncButton";
import { Card, TableSkeleton, formatDateTime } from "@/components/admin/ui";

export const metadata = { title: "Nguồn YouTube" };

export default function AdminSourcesPage() {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <Sources />
    </Suspense>
  );
}

function youtubeUrl(type: string, id: string) {
  return type === SOURCE_TYPE.CHANNEL
    ? `https://www.youtube.com/channel/${encodeURIComponent(id)}`
    : `https://www.youtube.com/playlist?list=${encodeURIComponent(id)}`;
}

async function Sources() {
  await requireAdmin();
  const sources = await db.source.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { movies: true } },
      syncLogs: { orderBy: { startedAt: "desc" }, take: 1, select: { error: true, startedAt: true } },
    },
  });

  return (
    <div className="space-y-6">
      <Card title="Thêm nguồn">
        <AddSourceForm />
      </Card>

      <Card title={`Danh sách nguồn (${sources.length})`}>
        {sources.length === 0 ? (
          <p className="text-sm text-neutral-400">Chưa có nguồn nào.</p>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-neutral-800 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="px-5 py-2 font-medium">Nguồn</th>
                  <th className="px-3 py-2 font-medium">Loại</th>
                  <th className="px-3 py-2 font-medium">Phim</th>
                  <th className="px-3 py-2 font-medium">Đồng bộ gần nhất</th>
                  <th className="px-3 py-2 font-medium">Trạng thái</th>
                  <th className="px-5 py-2 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {sources.map((s) => {
                  const lastLog = s.syncLogs[0];
                  return (
                    <tr key={s.id} className={s.enabled ? "" : "opacity-60"}>
                      <td className="px-5 py-3 align-top">
                        <div className="flex items-center gap-3">
                          {s.thumbnailUrl && (
                            // eslint-disable-next-line @next/next/no-img-element -- remote YouTube avatar; image host config is owned by another module
                            <img src={s.thumbnailUrl} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-medium text-white">{s.title}</p>
                            <a
                              href={youtubeUrl(s.type, s.youtubeId)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-xs text-neutral-500 hover:text-red-400"
                            >
                              {s.youtubeId}
                            </a>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 align-top text-neutral-300">
                        {s.type === SOURCE_TYPE.CHANNEL ? "Kênh" : "Playlist"}
                      </td>
                      <td className="px-3 py-3 align-top text-neutral-300">{s._count.movies}</td>
                      <td className="px-3 py-3 align-top text-neutral-300">
                        {formatDateTime(s.lastSyncedAt)}
                        {lastLog?.error && (
                          <p className="mt-1 max-w-xs text-xs text-red-400" title={lastLog.error}>
                            Lỗi: {lastLog.error}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 align-top">
                        <form action={toggleSourceAction}>
                          <input type="hidden" name="sourceId" value={s.id} />
                          <input type="hidden" name="enabled" value={s.enabled ? "false" : "true"} />
                          <button
                            type="submit"
                            className={
                              "rounded-full border px-2.5 py-0.5 text-xs font-medium " +
                              (s.enabled
                                ? "border-green-800 bg-green-900/40 text-green-300 hover:bg-green-900/70"
                                : "border-neutral-700 bg-neutral-800 text-neutral-300 hover:bg-neutral-700")
                            }
                            title={s.enabled ? "Bấm để tắt" : "Bấm để bật"}
                          >
                            {s.enabled ? "Đang bật" : "Đã tắt"}
                          </button>
                        </form>
                      </td>
                      <td className="px-5 py-3 text-right align-top">
                        <SyncButton sourceId={s.id} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
