import { Fragment, Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { SOURCE_KIND, SOURCE_TYPE } from "@/lib/constants";
import { takedownAction, updateSourceSettingsAction } from "../series-actions";
import ActionForm from "@/components/admin/ActionForm";
import SourceSettingsFields from "@/components/admin/SourceSettingsFields";
import { Badge } from "@/components/ui/Badge";
import SubmitButton from "@/components/admin/SubmitButton";
import { Input } from "@/components/ui/Input";
import { toggleSourceAction } from "../actions";
import AddSourceForm from "@/components/admin/AddSourceForm";
import BulkAddSourcesForm from "@/components/admin/BulkAddSourcesForm";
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
        <details className="mt-5 border-t border-line pt-4">
          <summary className="cursor-pointer text-sm font-semibold text-foreground hover:text-accent">
            Thêm nhiều nguồn cùng lúc
          </summary>
          <div className="mt-3">
            <BulkAddSourcesForm />
          </div>
        </details>
      </Card>

      <Card title={`Danh sách nguồn (${sources.length})`}>
        {sources.length === 0 ? (
          <p className="text-sm text-muted">Chưa có nguồn nào.</p>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-subtle">
                <tr>
                  <th className="px-5 py-2 font-medium">Nguồn</th>
                  <th className="px-3 py-2 font-medium">Loại</th>
                  <th className="px-3 py-2 font-medium">Phim</th>
                  <th className="px-3 py-2 font-medium">Đồng bộ gần nhất</th>
                  <th className="px-3 py-2 font-medium">Trạng thái</th>
                  <th className="px-5 py-2 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sources.map((s) => {
                  const lastLog = s.syncLogs[0];
                  return (
                    <Fragment key={s.id}>
                    <tr className={(s.enabled ? "" : "opacity-60 ") + "border-b-0"}>
                      <td className="px-5 py-3 align-top">
                        <div className="flex items-center gap-3">
                          {s.thumbnailUrl && (
                            // eslint-disable-next-line @next/next/no-img-element -- remote YouTube avatar; image host config is owned by another module
                            <img src={s.thumbnailUrl} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">{s.title}</p>
                            <a
                              href={youtubeUrl(s.type, s.youtubeId)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-xs text-subtle hover:text-accent"
                            >
                              {s.youtubeId}
                            </a>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 align-top text-foreground/85">
                        <div className="space-y-1">
                          <p>{s.type === SOURCE_TYPE.CHANNEL ? "Kênh" : "Playlist"}</p>
                          {s.kind === SOURCE_KIND.AI_SERIES ? <Badge tone="info">Phim AI</Badge> : <Badge>Phim lẻ</Badge>}
                          {s.ageWarning ? <Badge tone="danger">18+</Badge> : null}
                        </div>
                      </td>
                      <td className="px-3 py-3 align-top text-foreground/85">{s._count.movies}</td>
                      <td className="px-3 py-3 align-top text-foreground/85">
                        {formatDateTime(s.lastSyncedAt)}
                        {lastLog?.error && (
                          <p className="mt-1 max-w-xs text-xs text-danger" title={lastLog.error}>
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
                                ? "border-success/30 bg-success/15 text-success hover:bg-success/25"
                                : "border-line bg-white/5 text-muted hover:text-foreground")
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
                    <tr className={s.enabled ? "" : "opacity-60"}>
                      <td colSpan={6} className="px-5 pb-3 pt-0">
                        <details className="group rounded-xl border border-line bg-white/[0.02] px-4 py-2">
                          <summary className="cursor-pointer text-xs font-medium text-muted hover:text-foreground">
                            Cài đặt nội dung &amp; gỡ nguồn
                          </summary>
                          <ActionForm action={updateSourceSettingsAction} className="mt-3 space-y-3" title="Đã lưu cài đặt nguồn">
                            <>
                                <input type="hidden" name="sourceId" value={s.id} />
                                <SourceSettingsFields idPrefix={`src-${s.id}`} values={s} />
                                <SubmitButton size="sm">
                                  Lưu cài đặt
                                </SubmitButton>
                              </>
                          </ActionForm>
                          <ActionForm
                            action={takedownAction}
                            className="mt-4 flex flex-col gap-2 border-t border-line pt-3 sm:flex-row sm:items-center"
                            title="Đã gỡ nguồn"
                            confirmText={`Gỡ nguồn “${s.title}”? Nguồn sẽ bị tắt và mọi video của nguồn bị ẩn vĩnh viễn.`}
                          >
                            <>
                                <input type="hidden" name="target" value="source" />
                                <input type="hidden" name="targetId" value={s.id} />
                                <Input name="reason" required minLength={3} placeholder="Lý do gỡ (khiếu nại bản quyền của…)" className="sm:max-w-md" />
                                <SubmitButton size="sm" variant="danger">
                                  Gỡ cả nguồn theo khiếu nại
                                </SubmitButton>
                              </>
                          </ActionForm>
                        </details>
                      </td>
                    </tr>
                    </Fragment>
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
