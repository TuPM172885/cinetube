// GET /api/cron/health?limit=200 — re-check stored movies and hide broken ones.
// Auth: `Authorization: Bearer <CRON_SECRET>`.
import { env } from "@/lib/env";
import { checkCronAuth } from "@/lib/sync/cron-auth";
import { DEMO_MODE_MESSAGE, checkMoviesHealth, isYoutubeConfigured } from "@/lib/sync";
import { expireCatalog } from "@/lib/catalog-cache";

export const maxDuration = 300;

export async function GET(request: Request) {
  const denied = checkCronAuth(request.headers.get("authorization"), env.CRON_SECRET);
  if (denied) return denied;

  if (!isYoutubeConfigured()) {
    return Response.json({ ok: true, demo: true, message: DEMO_MODE_MESSAGE });
  }
  const raw = Number(new URL(request.url).searchParams.get("limit") ?? 200);
  const limit = Number.isFinite(raw) ? Math.min(Math.max(Math.trunc(raw), 1), 2000) : 200;
  let result: Awaited<ReturnType<typeof checkMoviesHealth>>;
  try {
    result = await checkMoviesHealth(limit);
  } finally {
    expireCatalog(); // hidden/restored movies must leave/return to the cached pages
  }
  return Response.json({ ok: !result.error, result });
}
