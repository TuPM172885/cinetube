"use server";

import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { expireCatalogNow } from "@/lib/catalog-cache";
import { addSource, syncSource } from "@/lib/sync";
import { MOVIE_STATUS } from "@/lib/constants";
import { env } from "@/lib/env";
import { publishBlockReason } from "@/components/admin/movie-rules";
import { sourceSettingsSchema } from "@/components/admin/source-settings";
import { parseSourceLines } from "@/components/admin/bulk-sources";
import type { SyncResult } from "@/lib/types";

export type ActionResult = { ok: boolean; message: string } | null;

const idSchema = z.string().trim().min(1).max(64);

function errorMessage(e: unknown): string {
  if (e instanceof Error && e.message) return e.message;
  return "Đã có lỗi xảy ra.";
}

function describeSync(r: SyncResult): ActionResult {
  // Partial run (time budget): not a failure, the admin just needs to run it again.
  if (r.remaining) return { ok: true, message: r.error ?? `Còn ${r.remaining} video — bấm “Đồng bộ ngay” lần nữa.` };
  if (r.error) return { ok: false, message: `Đồng bộ lỗi: ${r.error}` };
  return {
    ok: true,
    message: `Đồng bộ xong: +${r.added} mới, ${r.updated} cập nhật, ${r.hidden} ẩn, ${r.skipped} bỏ qua.`,
  };
}

export async function addSourceAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const parsed = z
    .string()
    .trim()
    .min(2, { error: "Vui lòng nhập URL kênh, URL playlist hoặc ID." })
    .max(500)
    .safeParse(formData.get("input") ?? "");
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  const settings = sourceSettingsSchema.safeParse(Object.fromEntries(formData));
  if (!settings.success) return { ok: false, message: settings.error.issues[0]?.message ?? "Cài đặt nguồn không hợp lệ." };

  let sourceId: string;
  let title: string;
  try {
    const source = await addSource(parsed.data, settings.data);
    sourceId = source.id;
    title = source.title;
  } catch (e) {
    return { ok: false, message: errorMessage(e) };
  }

  let message = `Đã thêm nguồn “${title}”.`;
  let ok = true;
  if (formData.get("syncNow") === "on") {
    try {
      const r = describeSync(await syncSource(sourceId));
      message += ` ${r?.message ?? ""}`;
      ok = r?.ok ?? true;
    } catch (e) {
      message += ` Đồng bộ lỗi: ${errorMessage(e)}`;
      ok = false;
    }
  }
  expireCatalogNow();
  revalidatePath("/", "layout");
  return { ok, message };
}

/** Per-line outcome of a bulk add (shown as a list under the form). */
export type BulkAddResult = { ok: boolean; message: string; lines: { input: string; ok: boolean; message: string }[] } | null;

/**
 * Add many sources at once (one URL / @handle / id per line), all with the same settings. Sources are
 * only created, not synced: syncing dozens of channels does not fit in one request — use each source's "Đồng bộ ngay"
 * or wait for the hourly RSS check / daily sync.
 */
export async function bulkAddSourcesAction(_prev: BulkAddResult, formData: FormData): Promise<BulkAddResult> {
  await requireAdmin();
  const { lines, dropped } = parseSourceLines(String(formData.get("inputs") ?? "").slice(0, 20_000));
  if (lines.length === 0) return { ok: false, message: "Nhập ít nhất một kênh hoặc playlist (mỗi dòng một nguồn).", lines: [] };
  const settings = sourceSettingsSchema.safeParse(Object.fromEntries(formData));
  if (!settings.success) {
    return { ok: false, message: settings.error.issues[0]?.message ?? "Cài đặt nguồn không hợp lệ.", lines: [] };
  }

  const results: NonNullable<BulkAddResult>["lines"] = [];
  for (const input of lines) {
    try {
      const source = await addSource(input, settings.data);
      results.push({ input, ok: true, message: `Đã thêm “${source.title}”` });
    } catch (e) {
      const message = errorMessage(e);
      results.push({ input, ok: false, message });
      if (/quota/i.test(message)) break; // no point trying the rest today
    }
  }
  const added = results.filter((r) => r.ok).length;
  if (added > 0) {
    expireCatalogNow();
    revalidatePath("/", "layout");
  }
  const skipped = lines.length - results.length;
  return {
    ok: added > 0,
    message:
      `Đã thêm ${added}/${lines.length} nguồn.` +
      (skipped ? ` Dừng sớm, còn ${skipped} dòng chưa xử lý.` : "") +
      (dropped ? ` Bỏ qua ${dropped} dòng vượt giới hạn.` : "") +
      (added ? " Bấm “Đồng bộ ngay” ở từng nguồn để lấy hết video, hoặc chờ lần đồng bộ hằng ngày." : ""),
    lines: results,
  };
}

export async function syncSourceAction(sourceId: string): Promise<ActionResult> {
  await requireAdmin();
  const id = idSchema.safeParse(sourceId);
  if (!id.success) return { ok: false, message: "Nguồn không hợp lệ." };
  try {
    const result = describeSync(await syncSource(id.data));
    expireCatalogNow();
    revalidatePath("/", "layout");
    return result;
  } catch (e) {
    expireCatalogNow(); // the sync may have written some videos before failing
    refresh();
    return { ok: false, message: errorMessage(e) };
  }
}

export async function toggleSourceAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = idSchema.safeParse(formData.get("sourceId"));
  if (!id.success) return;
  const enabled = formData.get("enabled") === "true";
  await db.source.updateMany({ where: { id: id.data }, data: { enabled } });
  refresh();
}

export async function setMovieStatusAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = idSchema.safeParse(formData.get("movieId"));
  const status = z.enum([MOVIE_STATUS.ACTIVE, MOVIE_STATUS.HIDDEN]).safeParse(formData.get("status"));
  if (!id.success || !status.success) return { ok: false, message: "Dữ liệu không hợp lệ." };

  const movie = await db.movie.findUnique({
    where: { id: id.data },
    select: { status: true, embeddable: true, blockedRegions: true },
  });
  if (!movie) return { ok: false, message: "Không tìm thấy phim." };

  if (status.data === MOVIE_STATUS.ACTIVE) {
    // Never publish a broken player: REMOVED / non-embeddable / region-blocked movies stay hidden.
    const reason = publishBlockReason(movie, env.APP_REGION);
    if (reason) return { ok: false, message: reason };
    await db.movie.update({ where: { id: id.data }, data: { status: MOVIE_STATUS.ACTIVE, hiddenByAdmin: false } });
  } else {
    if (movie.status === MOVIE_STATUS.REMOVED) return { ok: false, message: "Phim đã bị gỡ trên YouTube." };
    // Manual hide: the flag stops sync/health checks from auto-restoring it. embeddable/blockedRegions untouched.
    await db.movie.update({ where: { id: id.data }, data: { status: MOVIE_STATUS.HIDDEN, hiddenByAdmin: true } });
  }
  // Catalog pages may be cached: invalidate everything.
  expireCatalogNow();
  revalidatePath("/", "layout");
  return { ok: true, message: status.data === MOVIE_STATUS.ACTIVE ? "Đã hiện phim." : "Đã ẩn phim." };
}
