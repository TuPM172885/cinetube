"use server";

import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { addSource, syncSource } from "@/lib/sync";
import { MOVIE_STATUS } from "@/lib/constants";
import { env } from "@/lib/env";
import { publishBlockReason } from "@/components/admin/movie-rules";
import { sourceSettingsSchema } from "@/components/admin/source-settings";
import type { SyncResult } from "@/lib/types";

export type ActionResult = { ok: boolean; message: string } | null;

const idSchema = z.string().trim().min(1).max(64);

function errorMessage(e: unknown): string {
  if (e instanceof Error && e.message) return e.message;
  return "Đã có lỗi xảy ra.";
}

function describeSync(r: SyncResult): ActionResult {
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
  revalidatePath("/", "layout");
  return { ok, message };
}

export async function syncSourceAction(sourceId: string): Promise<ActionResult> {
  await requireAdmin();
  const id = idSchema.safeParse(sourceId);
  if (!id.success) return { ok: false, message: "Nguồn không hợp lệ." };
  try {
    const result = describeSync(await syncSource(id.data));
    revalidatePath("/", "layout");
    return result;
  } catch (e) {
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
  revalidatePath("/", "layout");
  return { ok: true, message: status.data === MOVIE_STATUS.ACTIVE ? "Đã hiện phim." : "Đã ẩn phim." };
}
