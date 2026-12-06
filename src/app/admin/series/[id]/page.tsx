import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { SERIES_MATCH, TAG_SOURCE } from "@/lib/constants";
import { sortTagSlugs } from "@/lib/series/tags";
import TagCheckboxes from "@/components/admin/TagCheckboxes";
import { episodeLabel } from "@/lib/series/group";
import { restoreSeriesAction, takedownAction, unconfirmVideoAction, updateSeriesTagsAction } from "../../series-actions";
import ActionForm from "@/components/admin/ActionForm";
import SeriesForm from "@/components/admin/SeriesForm";
import { Card, StatusBadge, TableSkeleton, formatDateTime } from "@/components/admin/ui";
import { Badge } from "@/components/ui/Badge";
import SubmitButton from "@/components/admin/SubmitButton";
import { Input } from "@/components/ui/Input";

export const metadata = { title: "Sửa bộ phim" };

export default function AdminSeriesEditPage({ params }: PageProps<"/admin/series/[id]">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <SeriesEdit params={params} />
    </Suspense>
  );
}

async function SeriesEdit({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const series = await db.series.findUnique({ where: { id } });
  if (!series) notFound();
  const tagRows = await db.seriesTag.findMany({ where: { seriesId: id }, select: { source: true, tag: { select: { slug: true } } } });
  const tagSlugs = sortTagSlugs(tagRows.map((t) => t.tag.slug));
  const byAdmin = tagRows.some((t) => t.source === TAG_SOURCE.ADMIN);
  const videos = await db.movie.findMany({
    where: { seriesId: id, seriesMatch: SERIES_MATCH.CONFIRMED },
    orderBy: [{ seasonFrom: "asc" }, { episodeFrom: "asc" }, { publishedAt: "asc" }],
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      channelTitle: true,
      publishedAt: true,
      videoKind: true,
      seasonFrom: true,
      seasonTo: true,
      episodeFrom: true,
      episodeTo: true,
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Link href="/admin/series" className="text-muted hover:text-accent">
          ← Bộ phim
        </Link>
        <Link href={`/series/${series.slug}`} className="text-accent hover:underline">
          Xem trang công khai
        </Link>
        <Link href={`/admin/series/review?series=${series.id}`} className="text-accent hover:underline">
          Video chờ duyệt của bộ này
        </Link>
      </div>

      <Card title={series.title}>
        <SeriesForm series={series} />
      </Card>

      <Card title="Nhãn thể loại">
        <ActionForm action={updateSeriesTagsAction} title="Đã lưu nhãn" className="space-y-4">
          <>
            <input type="hidden" name="seriesId" value={series.id} />
            <p className="text-sm text-muted">
              {byAdmin
                ? "Nhãn do admin chọn tay — đồng bộ sẽ không tự đổi. Bỏ chọn hết rồi lưu để quay về nhãn tự động."
                : "Nhãn đang được gắn tự động theo tên bộ và tên video. Lưu ở đây để chốt nhãn bằng tay."}
            </p>
            <TagCheckboxes selected={tagSlugs} />
            <SubmitButton size="sm">Lưu nhãn</SubmitButton>
          </>
        </ActionForm>
      </Card>

      <Card title="Gỡ theo khiếu nại bản quyền">
        {series.hiddenByAdmin ? (
          <div className="space-y-3 text-sm">
            <p className="text-foreground/85">
              <Badge tone="danger">Đã gỡ</Badge> Lý do: {series.takedownReason ?? "—"}
            </p>
            <ActionForm action={restoreSeriesAction} title="Đã hiện lại">
              <>
                  <input type="hidden" name="seriesId" value={series.id} />
                  <SubmitButton variant="outline" size="sm">
                    Hiện lại bộ phim
                  </SubmitButton>
                </>
            </ActionForm>
          </div>
        ) : (
          <ActionForm
            action={takedownAction}
            title="Đã gỡ"
            className="flex flex-wrap items-end gap-3"
            confirmText="Gỡ cả bộ phim khỏi trang công khai?"
          >
            <>
                <input type="hidden" name="target" value="series" />
                <input type="hidden" name="targetId" value={series.id} />
                <label className="min-w-64 flex-1 space-y-1.5 text-sm">
                  <span className="block font-medium text-foreground/90">Lý do (ai khiếu nại, ngày nào)</span>
                  <Input name="reason" required minLength={3} maxLength={500} />
                </label>
                <SubmitButton variant="danger">
                  Gỡ cả bộ
                </SubmitButton>
              </>
          </ActionForm>
        )}
      </Card>

      <Card title={`Video đã duyệt (${videos.length})`}>
        {videos.length === 0 ? (
          <p className="text-sm text-muted">Chưa có video nào được duyệt vào bộ này.</p>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-subtle">
                <tr>
                  <th className="px-5 py-2 font-medium">Tập</th>
                  <th className="px-3 py-2 font-medium">Video</th>
                  <th className="px-3 py-2 font-medium">Trạng thái</th>
                  <th className="px-5 py-2 font-medium text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {videos.map((v) => (
                  <tr key={v.id}>
                    <td className="whitespace-nowrap px-5 py-3 font-medium text-foreground">{episodeLabel(v)}</td>
                    <td className="px-3 py-3">
                      <Link href={`/movies/${v.slug}`} className="line-clamp-1 text-foreground/90 hover:text-accent">
                        {v.title}
                      </Link>
                      <p className="text-xs text-subtle">
                        {v.channelTitle} · {formatDateTime(v.publishedAt)}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={v.status} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <ActionForm action={unconfirmVideoAction} title="Đã đưa về hàng chờ">
                          <>
                              <input type="hidden" name="movieId" value={v.id} />
                              <SubmitButton variant="ghost" size="sm">
                                Bỏ duyệt
                              </SubmitButton>
                            </>
                        </ActionForm>
                        <ActionForm action={takedownAction} title="Đã gỡ video" className="flex gap-2" confirmText="Gỡ video này theo khiếu nại?">
                          <>
                              <input type="hidden" name="target" value="movie" />
                              <input type="hidden" name="targetId" value={v.id} />
                              <Input name="reason" required minLength={3} maxLength={500} placeholder="Lý do gỡ" aria-label="Lý do gỡ" className="h-8 w-40 text-xs" />
                              <SubmitButton variant="danger" size="sm">
                                Gỡ
                              </SubmitButton>
                            </>
                        </ActionForm>
                      </div>
                    </td>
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
