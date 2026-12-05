import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { normalizeProgress, parseProgress } from "@/lib/auth/validation";

/**
 * POST /api/progress  body {movieId, positionSec, durationSec} → 204.
 * Accepts application/json and the text/plain body sent by navigator.sendBeacon.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const raw = await req.text();
  if (raw.length > 4096) return NextResponse.json({ error: "Dữ liệu quá lớn" }, { status: 413 });
  const parsed = parseProgress(raw);
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });

  const { movieId } = parsed.data;
  const movie = await db.movie.findUnique({ where: { id: movieId }, select: { durationSec: true } });
  if (!movie) return NextResponse.json({ error: "Không tìm thấy phim" }, { status: 404 });

  const { positionSec, durationSec } = normalizeProgress(
    parsed.data.positionSec,
    parsed.data.durationSec,
    movie.durationSec,
  );
  await db.watchProgress.upsert({
    where: { userId_movieId: { userId: user.id, movieId } },
    create: { userId: user.id, movieId, positionSec, durationSec },
    update: { positionSec, durationSec },
  });
  return new Response(null, { status: 204 });
}
