"use server";
// Admin actions for AI series: sources settings, series CRUD, the review queue and takedowns.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { expireCatalogNow } from "@/lib/catalog-cache";
import { MOVIE_STATUS, SERIES_MATCH, SERIES_STATUS, SOURCE_KIND, VIDEO_KIND } from "@/lib/constants";
import { checkbox, optInt, sourceSettingsSchema } from "@/components/admin/source-settings";
import { uniqueSlug } from "@/lib/slug";
import { reparseUnreviewed } from "@/lib/series/backfill";
import { NOT_AN_EPISODE } from "@/lib/series/assign";
import { autoConfirmSeries } from "@/lib/series/auto";
import { retagSeries, retagSeriesSafely, setSeriesTagsByAdmin } from "@/lib/series/tagging";
import { TAG_BY_SLUG } from "@/lib/series/tags";
import type { ActionResult } from "./actions";

const id = z.string().trim().min(1).max(64);

function fail(e: z.ZodError | string): ActionResult {
  return { ok: false, message: typeof e === "string" ? e : (e.issues[0]?.message ?? "Dữ liệu không hợp lệ.") };
}

function done(message: string): ActionResult {
  expireCatalogNow();
  revalidatePath("/", "layout");
  return { ok: true, message };
}

/** Lines (or commas-free lines) of a textarea → trimmed unique aliases. */
function aliasesOf(raw: FormDataEntryValue | null): string[] {
  return [...new Set(String(raw ?? "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean))].slice(0, 30);
}

// ---------------------------------------------------------------------------------------------
// Sources

export async function updateSourceSettingsAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const sourceId = id.safeParse(formData.get("sourceId"));
  const s = sourceSettingsSchema.safeParse(Object.fromEntries(formData));
  if (!sourceId.success) return fail("Nguồn không hợp lệ.");
  if (!s.success) return fail(s.error);

  const before = await db.source.findUnique({ where: { id: sourceId.data }, select: { kind: true } });
  if (!before) return fail("Không tìm thấy nguồn.");
  await db.source.update({
    where: { id: sourceId.data },
    data: s.data,
  });

  let changed = 0;
  if (s.data.kind === SOURCE_KIND.AI_SERIES) {
    // New numbering style or newly AI: (re)read episode numbers of unreviewed videos.
    changed = await reparseUnreviewed(sourceId.data);
  } else if (before.kind === SOURCE_KIND.AI_SERIES) {
    // No longer an AI source: its unreviewed videos go back to being ordinary films.
    changed = (
      await db.movie.updateMany({
        where: { sourceId: sourceId.data, NOT: { seriesMatch: SERIES_MATCH.CONFIRMED } },
        data: NOT_AN_EPISODE,
      })
    ).count;
  }
  return done(`Đã lưu cài đặt nguồn${changed ? `, cập nhật ${changed} video` : ""}. Ngưỡng thời lượng mới áp dụng từ lần đồng bộ sau.`);
}

// ---------------------------------------------------------------------------------------------
// Series

const seriesSchema = z.object({
  title: z.string().trim().min(2, { error: "Tên bộ phim quá ngắn." }).max(200),
  description: z.string().trim().max(5000).default(""),
  posterUrl: z
    .union([z.literal(""), z.url({ protocol: /^https$/, error: "Ảnh phải là URL https." })])
    .default("")
    .transform((v) => v || null),
  status: z.enum([SERIES_STATUS.ONGOING, SERIES_STATUS.COMPLETED]).default(SERIES_STATUS.ONGOING),
  ageWarning: checkbox,
});

export async function createSeriesAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const s = seriesSchema.safeParse(Object.fromEntries(formData));
  if (!s.success) return fail(s.error);
  const slug = await uniqueSlug(s.data.title, async (x) => (await db.series.findUnique({ where: { slug: x }, select: { id: true } })) !== null, "phim-ai");
  const created = await db.series.create({
    data: { ...s.data, slug, aliases: JSON.stringify(aliasesOf(formData.get("aliases"))) },
    select: { id: true },
  });
  const matched = await reparseUnreviewed();
  await retagSeriesSafely([created.id]);
  return done(`Đã tạo bộ “${s.data.title}”. ${matched} video được đề xuất lại — xem hàng chờ duyệt.`);
}

export async function updateSeriesAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const seriesId = id.safeParse(formData.get("seriesId"));
  const s = seriesSchema.safeParse(Object.fromEntries(formData));
  if (!seriesId.success) return fail("Bộ phim không hợp lệ.");
  if (!s.success) return fail(s.error);
  const updated = await db.series.updateMany({
    where: { id: seriesId.data },
    data: { ...s.data, aliases: JSON.stringify(aliasesOf(formData.get("aliases"))) },
  });
  if (updated.count === 0) return fail("Không tìm thấy bộ phim.");
  const matched = await reparseUnreviewed();
  await retagSeriesSafely([seriesId.data]);
  return done(`Đã lưu.${matched ? ` ${matched} video được đề xuất lại.` : ""}`);
}

/** Labels picked by hand (checkboxes "tags"). None checked → the series goes back to automatic labels. */
export async function updateSeriesTagsAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const seriesId = id.safeParse(formData.get("seriesId"));
  if (!seriesId.success) return fail("Bộ phim không hợp lệ.");
  if (!(await db.series.findUnique({ where: { id: seriesId.data }, select: { id: true } }))) return fail("Không tìm thấy bộ phim.");
  const slugs = formData.getAll("tags").map(String).filter((s) => TAG_BY_SLUG.has(s));
  await setSeriesTagsByAdmin(seriesId.data, slugs);
  return done(slugs.length ? `Đã lưu ${slugs.length} nhãn (admin chọn tay).` : "Đã bỏ nhãn chọn tay — bộ phim dùng lại nhãn tự động.");
}

/** Re-run keyword (and AI, when configured) labelling on every series not labelled by hand. */
export async function retagAllSeriesAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  void formData;
  const r = await retagSeries(undefined, { ai: true });
  const aiNote = r.aiGuessed ? `, ${r.aiGuessed} nhờ AI` : "";
  return done(`Đã gắn nhãn lại ${r.series - r.skippedAdmin} bộ (${r.tagged} có nhãn${aiNote}; bỏ qua ${r.skippedAdmin} bộ admin chọn tay).`);
}

// ---------------------------------------------------------------------------------------------
// Review queue

const reviewSchema = z.object({
  movieId: id,
  decision: z.enum(["confirm", "reject"]),
  seriesId: z.string().trim().max(64).default(""),
  videoKind: z
    .enum([VIDEO_KIND.EPISODE, VIDEO_KIND.SEASON, VIDEO_KIND.COMPILATION, VIDEO_KIND.STANDALONE])
    .default(VIDEO_KIND.EPISODE),
  seasonFrom: optInt,
  seasonTo: optInt,
  episodeFrom: optInt,
  episodeTo: optInt,
});

export async function reviewVideoAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const r = reviewSchema.safeParse(Object.fromEntries(formData));
  if (!r.success) return fail(r.error);
  const { movieId, decision, seriesId, ...episode } = r.data;

  if (decision === "reject") {
    await db.movie.updateMany({ where: { id: movieId }, data: { seriesMatch: SERIES_MATCH.REJECTED, seriesId: null } });
    return done("Đã loại video khỏi hàng chờ.");
  }

  if (!seriesId) return fail("Chọn bộ phim trước khi xác nhận.");
  if (!(await db.series.findUnique({ where: { id: seriesId }, select: { id: true } }))) return fail("Không tìm thấy bộ phim.");
  if (episode.videoKind === VIDEO_KIND.EPISODE && episode.episodeFrom === null) return fail("Tập lẻ cần có số tập.");
  if (episode.videoKind === VIDEO_KIND.SEASON && episode.seasonFrom === null) return fail("Video trọn mùa cần có số mùa.");
  const fixed = {
    ...episode,
    seasonTo: episode.seasonTo ?? episode.seasonFrom,
    episodeTo: episode.episodeTo ?? episode.episodeFrom,
  };
  await db.movie.updateMany({
    where: { id: movieId },
    data: { ...fixed, seriesId, seriesMatch: SERIES_MATCH.CONFIRMED, seriesConfirmedAt: new Date() },
  });
  const more = await autoConfirmSeries([seriesId]);
  await retagSeriesSafely([seriesId]);
  return done(`Đã xác nhận video vào bộ phim${more ? ` (tự xác nhận thêm ${more} tập liền sau)` : ""}.`);
}

/** Confirm every selected video that already has a guessed series (AUTO), keeping its guessed numbers. */
export async function bulkConfirmAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const ids = z.array(id).max(500).safeParse(formData.getAll("ids"));
  if (!ids.success || ids.data.length === 0) return fail("Chưa chọn video nào.");
  const where = { id: { in: ids.data }, seriesMatch: SERIES_MATCH.AUTO, seriesId: { not: null } };
  const touched = await db.movie.findMany({ where, select: { seriesId: true } });
  const r = await db.movie.updateMany({ where, data: { seriesMatch: SERIES_MATCH.CONFIRMED, seriesConfirmedAt: new Date() } });
  const skipped = ids.data.length - r.count;
  const touchedIds = [...new Set(touched.map((t) => t.seriesId!))];
  const more = touchedIds.length ? await autoConfirmSeries(touchedIds) : 0;
  await retagSeriesSafely(touchedIds);
  return done(
    `Đã xác nhận ${r.count} video${skipped ? ` (bỏ qua ${skipped} video chưa có bộ phim đề xuất)` : ""}` +
      `${more ? `, tự xác nhận thêm ${more} tập liền sau` : ""}.`,
  );
}

/** Send a confirmed video back to the review queue (hidden from the public until confirmed again). */
export async function unconfirmVideoAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const movieId = id.safeParse(formData.get("movieId"));
  if (!movieId.success) return fail("Video không hợp lệ.");
  // seriesGuessBy null: an admin pulled it back, so auto-confirm must not publish it again by itself.
  await db.movie.updateMany({
    where: { id: movieId.data },
    data: { seriesMatch: SERIES_MATCH.AUTO, seriesConfirmedAt: null, seriesGuessBy: null },
  });
  return done("Đã đưa video về hàng chờ duyệt.");
}

// ---------------------------------------------------------------------------------------------
// Copyright takedowns

const takedownSchema = z.object({
  target: z.enum(["movie", "series", "source"]),
  targetId: id,
  reason: z.string().trim().min(3, { error: "Nhập lý do (ví dụ: khiếu nại của ai, ngày nào)." }).max(500),
});

/**
 * Remove content after a copyright complaint. Videos are hidden with hiddenByAdmin so sync/health
 * never restore them; a series is hidden as a whole; a source is disabled and all its videos hidden.
 */
export async function takedownAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const t = takedownSchema.safeParse(Object.fromEntries(formData));
  if (!t.success) return fail(t.error);
  const { target, targetId, reason } = t.data;
  const hide = { status: MOVIE_STATUS.HIDDEN, hiddenByAdmin: true, takedownReason: reason };

  if (target === "movie") {
    const r = await db.movie.updateMany({ where: { id: targetId }, data: hide });
    return r.count ? done("Đã gỡ video theo khiếu nại.") : fail("Không tìm thấy video.");
  }
  if (target === "series") {
    const r = await db.series.updateMany({ where: { id: targetId }, data: { hiddenByAdmin: true, takedownReason: reason } });
    return r.count ? done("Đã gỡ cả bộ phim khỏi trang công khai.") : fail("Không tìm thấy bộ phim.");
  }
  const [source, movies] = await db.$transaction([
    db.source.updateMany({ where: { id: targetId }, data: { enabled: false } }),
    db.movie.updateMany({ where: { sourceId: targetId }, data: hide }),
  ]);
  return source.count ? done(`Đã tắt nguồn và gỡ ${movies.count} video.`) : fail("Không tìm thấy nguồn.");
}

/** Undo a series takedown. Individual videos are restored from the movies admin page. */
export async function restoreSeriesAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const seriesId = id.safeParse(formData.get("seriesId"));
  if (!seriesId.success) return fail("Bộ phim không hợp lệ.");
  await db.series.updateMany({ where: { id: seriesId.data }, data: { hiddenByAdmin: false, takedownReason: null } });
  return done("Đã hiện lại bộ phim.");
}
