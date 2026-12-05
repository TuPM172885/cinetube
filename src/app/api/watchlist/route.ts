import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { movieIdSchema, parseJsonBody } from "@/lib/auth/validation";

type Ctx = { userId: string; movieId: string } | NextResponse;

async function resolve(req: Request): Promise<Ctx> {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const raw = await req.text();
  const parsed = movieIdSchema.safeParse(parseJsonBody(raw.slice(0, 2048)));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const movie = await db.movie.findUnique({ where: { id: parsed.data.movieId }, select: { id: true } });
  if (!movie) return NextResponse.json({ error: "Không tìm thấy phim" }, { status: 404 });
  return { userId: user.id, movieId: movie.id };
}

/** POST /api/watchlist {movieId} → 200 {inList: true} */
export async function POST(req: Request) {
  const ctx = await resolve(req);
  if (ctx instanceof NextResponse) return ctx;
  await db.watchlistItem.upsert({
    where: { userId_movieId: ctx },
    create: ctx,
    update: {},
  });
  return NextResponse.json({ inList: true });
}

/** DELETE /api/watchlist {movieId} → 200 {inList: false} */
export async function DELETE(req: Request) {
  const ctx = await resolve(req);
  if (ctx instanceof NextResponse) return ctx;
  await db.watchlistItem.deleteMany({ where: ctx });
  return NextResponse.json({ inList: false });
}
