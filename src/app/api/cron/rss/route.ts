// GET /api/cron/rss — hourly: read every enabled source's RSS feed and import new videos (new episodes
// of AI series show up within ~1 hour). Triggered by .github/workflows/rss-cron.yml.
// Auth: `Authorization: Bearer <CRON_SECRET>`. Not cached: it reads request headers and the DB.
import { env } from "@/lib/env";
import { checkCronAuth } from "@/lib/sync/cron-auth";
import { checkRssFeeds, DEMO_MODE_MESSAGE, isYoutubeConfigured } from "@/lib/sync";

export const maxDuration = 120;

export async function GET(request: Request) {
  const denied = checkCronAuth(request.headers.get("authorization"), env.CRON_SECRET);
  if (denied) return denied;

  if (!isYoutubeConfigured()) {
    return Response.json({ ok: true, demo: true, message: DEMO_MODE_MESSAGE });
  }
  const startedAt = Date.now();
  const result = await checkRssFeeds();
  return Response.json({ ok: result.errors.length === 0, ...result, tookMs: Date.now() - startedAt });
}
