// GET /api/cron/rss — hourly: read every enabled source's RSS feed and import new videos (new episodes
// of AI series show up within ~1 hour). Triggered externally (.github/workflows/rss-cron.yml or any
// scheduler); page views also trigger the same job through /api/tick (src/lib/sync/lazy-cron.ts).
// Auth: `Authorization: Bearer <CRON_SECRET>`. Not cached: it reads request headers and the DB.
import { env } from "@/lib/env";
import { checkCronAuth } from "@/lib/sync/cron-auth";
import { DEMO_MODE_MESSAGE, isYoutubeConfigured } from "@/lib/sync";
import { markJobRun, RSS_JOB, runRssJob } from "@/lib/sync/lazy-cron";
import { expireCatalog } from "@/lib/catalog-cache";

export const maxDuration = 120;

export async function GET(request: Request) {
  const denied = checkCronAuth(request.headers.get("authorization"), env.CRON_SECRET);
  if (denied) return denied;

  if (!isYoutubeConfigured()) {
    return Response.json({ ok: true, demo: true, message: DEMO_MODE_MESSAGE });
  }
  // Mark first, so page views don't start a second check while this one runs.
  await markJobRun(RSS_JOB).catch(() => {});
  let result: Awaited<ReturnType<typeof runRssJob>>;
  try {
    result = await runRssJob();
  } finally {
    expireCatalog();
  }
  return Response.json({ ok: result.errors.length === 0, ...result });
}
