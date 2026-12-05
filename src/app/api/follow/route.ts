import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { parseJsonBody } from "@/lib/auth/validation";

const seriesIdSchema = z.object({ seriesId: z.string().trim().min(1).max(64) });

type Ctx = { userId: string; seriesId: string } | NextResponse;

async function resolve(req: Request): Promise<Ctx> {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const raw = await req.text();
  const parsed = seriesIdSchema.safeParse(parseJsonBody(raw.slice(0, 2048)));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const series = await db.series.findFirst({ where: { id: parsed.data.seriesId, hiddenByAdmin: false }, select: { id: true } });
  if (!series) return NextResponse.json({ error: "Không tìm thấy bộ phim" }, { status: 404 });
  return { userId: user.id, seriesId: series.id };
}

/** POST /api/follow {seriesId} → 200 {following: true} */
export async function POST(req: Request) {
  const ctx = await resolve(req);
  if (ctx instanceof NextResponse) return ctx;
  await db.seriesFollow.upsert({ where: { userId_seriesId: ctx }, create: ctx, update: {} });
  return NextResponse.json({ following: true });
}

/** DELETE /api/follow {seriesId} → 200 {following: false} */
export async function DELETE(req: Request) {
  const ctx = await resolve(req);
  if (ctx instanceof NextResponse) return ctx;
  await db.seriesFollow.deleteMany({ where: ctx });
  return NextResponse.json({ following: false });
}
