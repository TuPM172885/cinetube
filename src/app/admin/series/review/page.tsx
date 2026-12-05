import { Suspense } from "react";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { SERIES_GUESS, SERIES_MATCH, SOURCE_KIND, VIDEO_KIND } from "@/lib/constants";
import { episodeLabel } from "@/lib/series/group";
import { bulkConfirmAction, reviewVideoAction } from "../../series-actions";
import ActionForm from "@/components/admin/ActionForm";
import { Card, Pagination, TableSkeleton, firstParam, formatDateTime, formatDuration, parsePage } from "@/components/admin/ui";
import { Badge, ChipLink } from "@/components/ui/Badge";
import SubmitButton from "@/components/admin/SubmitButton";
import { Input, Select } from "@/components/ui/Input";

export const metadata = { title: "Duyệt tập phim AI" };

const PAGE_SIZE = 50;

const KIND_OPTIONS = [
  { value: VIDEO_KIND.EPISODE, label: "Tập lẻ" },
  { value: VIDEO_KIND.SEASON, label: "Trọn mùa" },
  { value: VIDEO_KIND.COMPILATION, label: "Bản gộp" },
  { value: VIDEO_KIND.STANDALONE, label: "Truyện lẻ" },
];

export default function ReviewPage({ searchParams }: PageProps<"/admin/series/review">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <Review searchParams={searchParams} />
    </Suspense>
  );
}

type Search = Record<string, string | string[] | undefined>;

async function Review({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin();
  const sp = await searchParams;
  const sourceId = firstParam(sp.source);
  const seriesId = firstParam(sp.series);
  const guess = firstParam(sp.guess); // "yes" | "no" | ""
  const page = parsePage(sp.page);

  const where: Prisma.MovieWhereInput = {
    source: { kind: SOURCE_KIND.AI_SERIES },
    OR: [{ seriesMatch: null }, { seriesMatch: SERIES_MATCH.AUTO }],
    ...(sourceId ? { sourceId } : {}),
    ...(seriesId ? { seriesId } : guess === "yes" ? { seriesId: { not: null } } : guess === "no" ? { seriesId: null } : {}),
  };

  const [sources, series, total, videos] = await Promise.all([
    db.source.findMany({ where: { kind: SOURCE_KIND.AI_SERIES }, orderBy: { title: "asc" }, select: { id: true, title: true } }),
    db.series.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true } }),
    db.movie.count({ where }),
    db.movie.findMany({
      where,
      orderBy: [{ seriesId: "asc" }, { seasonFrom: "asc" }, { episodeFrom: "asc" }, { publishedAt: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        slug: true,
        title: true,
        youtubeId: true,
        thumbnailUrl: true,
        durationSec: true,
        publishedAt: true,
        channelTitle: true,
        seriesId: true,
        seriesGuessBy: true,
        videoKind: true,
        seasonFrom: true,
        seasonTo: true,
        episodeFrom: true,
        episodeTo: true,
      },
    }),
  ]);

  // Warnings against what is already confirmed: the same episode exists (this becomes an alternate copy)
  // or the episode number skips ahead of the last confirmed one in that season.
  const seriesIds = [...new Set(videos.map((v) => v.seriesId).filter((x): x is string => x !== null))];
  const confirmed = seriesIds.length
    ? await db.movie.findMany({
        where: { seriesId: { in: seriesIds }, seriesMatch: SERIES_MATCH.CONFIRMED, videoKind: VIDEO_KIND.EPISODE },
        select: { seriesId: true, seasonFrom: true, episodeFrom: true },
      })
    : [];
  const key = (s: string | null, season: number | null, ep: number | null) => `${s}|${season ?? 1}|${ep}`;
  const have = new Set(confirmed.map((c) => key(c.seriesId, c.seasonFrom, c.episodeFrom)));
  const lastEp = new Map<string, number>();
  for (const c of confirmed) {
    const k = `${c.seriesId}|${c.seasonFrom ?? 1}`;
    lastEp.set(k, Math.max(lastEp.get(k) ?? 0, c.episodeFrom ?? 0));
  }
  const pageKeys = new Map<string, number>();
  for (const v of videos) {
    if (v.videoKind === VIDEO_KIND.EPISODE && v.seriesId) {
      const k = key(v.seriesId, v.seasonFrom, v.episodeFrom);
      pageKeys.set(k, (pageKeys.get(k) ?? 0) + 1);
    }
  }
  function warnings(v: (typeof videos)[number]): string[] {
    if (v.videoKind !== VIDEO_KIND.EPISODE || !v.seriesId || v.episodeFrom === null) return [];
    const out: string[] = [];
    const k = key(v.seriesId, v.seasonFrom, v.episodeFrom);
    if (have.has(k)) out.push("Đã có bản đã duyệt của tập này — video sẽ thành bản dự phòng");
    else if ((pageKeys.get(k) ?? 0) > 1) out.push("Trùng số tập với video khác trong hàng chờ");
    const last = lastEp.get(`${v.seriesId}|${v.seasonFrom ?? 1}`);
    if (last !== undefined && v.episodeFrom > last + 1) out.push(`Nhảy cóc: tập đã duyệt cuối của mùa này là ${last}`);
    return out;
  }

  const suggestedIds = videos.filter((v) => v.seriesId).map((v) => v.id);
  const params = { source: sourceId || undefined, series: seriesId || undefined, guess: guess || undefined };
  const filterHref = (patch: Partial<typeof params>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, ...patch })) if (v) q.set(k, v);
    const s = q.toString();
    return s ? `/admin/series/review?${s}` : "/admin/series/review";
  };

  return (
    <div className="space-y-6">
      <Card title={`Hàng chờ duyệt (${total})`}>
        <div className="space-y-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted">Đề xuất:</span>
            <ChipLink href={filterHref({ guess: undefined, series: undefined })} active={!guess && !seriesId}>
              Tất cả
            </ChipLink>
            <ChipLink href={filterHref({ guess: "yes", series: undefined })} active={guess === "yes"}>
              Đã đoán được bộ
            </ChipLink>
            <ChipLink href={filterHref({ guess: "no", series: undefined })} active={guess === "no"}>
              Chưa rõ bộ
            </ChipLink>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted">Nguồn:</span>
            <ChipLink href={filterHref({ source: undefined })} active={!sourceId}>
              Tất cả
            </ChipLink>
            {sources.map((s) => (
              <ChipLink key={s.id} href={filterHref({ source: s.id })} active={sourceId === s.id}>
                {s.title}
              </ChipLink>
            ))}
          </div>
          {seriesId ? (
            <p>
              Đang lọc theo bộ <strong>{series.find((s) => s.id === seriesId)?.title ?? seriesId}</strong> ·{" "}
              <Link href={filterHref({ series: undefined })} className="text-accent hover:underline">
                bỏ lọc
              </Link>
            </p>
          ) : null}
          {series.length === 0 ? (
            <p className="text-warning">
              Chưa có bộ phim nào. <Link href="/admin/series" className="text-accent hover:underline">Tạo bộ phim</Link> trước để video được đề xuất tự động.
            </p>
          ) : null}
        </div>

        {suggestedIds.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
            <ActionForm id="bulk" action={bulkConfirmAction} title="Đã xác nhận">
              <SubmitButton size="sm">Xác nhận các video đã tick</SubmitButton>
            </ActionForm>
            <ActionForm
              action={bulkConfirmAction}
              title="Đã xác nhận"
              confirmText={`Xác nhận ${suggestedIds.length} video có bộ đề xuất trên trang này, giữ nguyên số mùa/tập đoán được?`}
            >
              <>
                  {suggestedIds.map((id) => (
                    <input key={id} type="hidden" name="ids" value={id} />
                  ))}
                  <SubmitButton size="sm" variant="outline">
                    Xác nhận cả {suggestedIds.length} video có đề xuất trên trang
                  </SubmitButton>
                </>
            </ActionForm>
            <span className="text-xs text-muted">Hàng loạt chỉ áp dụng cho video đã có bộ đề xuất, giữ số mùa/tập đoán được.</span>
          </div>
        ) : null}
      </Card>

      {videos.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">Không còn video nào chờ duyệt.</p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {videos.map((v) => {
            const fid = `rv-${v.id}`;
            const warn = warnings(v);
            return (
              <li key={v.id} className="rounded-2xl border border-line bg-surface p-4">
                <ActionForm action={reviewVideoAction} id={fid} title="Đã cập nhật" className="space-y-3">
                  <>
                      <input type="hidden" name="movieId" value={v.id} />
                      <div className="flex gap-3">
                        {v.seriesId ? (
                          <input
                            type="checkbox"
                            name="ids"
                            value={v.id}
                            form="bulk"
                            aria-label="Chọn để xác nhận hàng loạt"
                            className="mt-1 size-4 shrink-0 accent-[var(--color-accent)]"
                          />
                        ) : (
                          <span className="size-4 shrink-0" />
                        )}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={v.thumbnailUrl} alt="" className="hidden aspect-video w-36 shrink-0 rounded-lg object-cover sm:block" loading="lazy" />
                        <div className="min-w-0 flex-1">
                          <a
                            href={`https://www.youtube.com/watch?v=${encodeURIComponent(v.youtubeId)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="line-clamp-2 font-medium text-foreground hover:text-accent"
                          >
                            {v.title}
                          </a>
                          <p className="mt-1 text-xs text-subtle">
                            {v.channelTitle} · {formatDuration(v.durationSec)} · {formatDateTime(v.publishedAt)}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            <Badge tone={v.seriesId ? "accent" : "neutral"}>Đoán: {episodeLabel(v)}</Badge>
                            {v.seriesGuessBy === SERIES_GUESS.AI && <Badge tone="neutral">AI đoán bộ</Badge>}
                            {warn.map((w) => (
                              <Badge key={w} tone="warning">
                                {w}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-[2fr_1fr_repeat(4,minmax(0,4.5rem))_auto] sm:items-end">
                        <label className="space-y-1 text-xs">
                          <span className="block text-muted">Bộ phim</span>
                          <Select name="seriesId" defaultValue={v.seriesId ?? ""} aria-label="Bộ phim">
                            <option value="">— Chọn bộ —</option>
                            {series.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.title}
                              </option>
                            ))}
                          </Select>
                        </label>
                        <label className="space-y-1 text-xs">
                          <span className="block text-muted">Loại</span>
                          <Select name="videoKind" defaultValue={KIND_OPTIONS.some((k) => k.value === v.videoKind) ? v.videoKind : VIDEO_KIND.EPISODE}>
                            {KIND_OPTIONS.map((k) => (
                              <option key={k.value} value={k.value}>
                                {k.label}
                              </option>
                            ))}
                          </Select>
                        </label>
                        <NumField name="seasonFrom" label="Mùa từ" value={v.seasonFrom} />
                        <NumField name="seasonTo" label="Mùa đến" value={v.seasonTo} />
                        <NumField name="episodeFrom" label="Tập từ" value={v.episodeFrom} />
                        <NumField name="episodeTo" label="Tập đến" value={v.episodeTo} />
                        <div className="flex gap-2">
                          <SubmitButton name="decision" value="confirm" size="sm">
                            Xác nhận
                          </SubmitButton>
                          <SubmitButton name="decision" value="reject" size="sm" variant="ghost" spinner={false}>
                            Loại
                          </SubmitButton>
                        </div>
                      </div>
                    </>
                </ActionForm>
              </li>
            );
          })}
        </ul>
      )}

      <Pagination basePath="/admin/series/review" params={params} page={page} totalPages={Math.ceil(total / PAGE_SIZE)} />
    </div>
  );
}

function NumField({ name, label, value }: { name: string; label: string; value: number | null }) {
  return (
    <label className="space-y-1 text-xs">
      <span className="block text-muted">{label}</span>
      <Input name={name} type="number" min={0} max={100000} inputMode="numeric" defaultValue={value ?? ""} />
    </label>
  );
}
