// POST /api/push {endpoint, keys: {p256dh, auth}} — save this browser's push subscription for the user
// (and send a confirmation notification). DELETE /api/push {endpoint} — forget it.
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { parseJsonBody } from "@/lib/auth/validation";
import { isPushConfigured, sendPush } from "@/lib/push";
import { isAllowedPushEndpoint } from "@/lib/push/plan";

const key = z.string().trim().min(16).max(256).regex(/^[A-Za-z0-9_-]+=*$/);
const endpoint = z.string().trim().max(1024).refine(isAllowedPushEndpoint, { error: "Dịch vụ push không được hỗ trợ" });
const subscribeSchema = z.object({ endpoint, keys: z.object({ p256dh: key, auth: key }) });
const unsubscribeSchema = z.object({ endpoint: z.string().trim().max(1024) });

export async function POST(req: Request) {
  if (!isPushConfigured()) return NextResponse.json({ error: "Thông báo chưa được bật trên máy chủ" }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const parsed = subscribeSchema.safeParse(parseJsonBody((await req.text()).slice(0, 4096)));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  const { endpoint, keys } = parsed.data;

  // Cap devices per user; the oldest subscriptions go first.
  const row = await db.pushEndpoint.upsert({
    where: { endpoint },
    create: { userId: user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth },
    update: { userId: user.id, p256dh: keys.p256dh, auth: keys.auth },
  });
  const extra = await db.pushEndpoint.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, skip: 10, select: { id: true } });
  if (extra.length) await db.pushEndpoint.deleteMany({ where: { id: { in: extra.map((e) => e.id) } } });

  let tested = false;
  try {
    tested = await sendPush(row, {
      title: "Đã bật thông báo CineTube",
      body: "Bạn sẽ nhận thông báo khi bộ phim đang theo dõi có tập mới.",
      url: "/",
      tag: "welcome",
    });
  } catch (e) {
    console.warn("[push] confirmation failed:", e instanceof Error ? e.message : e);
  }
  return NextResponse.json({ subscribed: true, tested });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const parsed = unsubscribeSchema.safeParse(parseJsonBody((await req.text()).slice(0, 2048)));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  await db.pushEndpoint.deleteMany({ where: { userId: user.id, endpoint: parsed.data.endpoint } });
  return NextResponse.json({ subscribed: false });
}
