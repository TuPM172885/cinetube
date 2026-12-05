// GET /api/cron/sync[?full=1] — sync every enabled source (then enrich new movies when TMDB/AI keys exist).
// Auth: `Authorization: Bearer <CRON_SECRET>`. Not cached: it reads request headers and the DB.
import { env } from "@/lib/env";
import { checkCronAuth } from "@/lib/sync/cron-auth";
import { DEMO_MODE_MESSAGE, enrichMovies, isYoutubeConfigured, syncAllSources } from "@/lib/sync";
import { notifyNewEpisodes } from "@/lib/push";
import { expireCatalog } from "@/lib/catalog-cache";

export const maxDuration = 300;

export async function GET(request: Request) {
  const denied = checkCronAuth(request.headers.get("authorization"), env.CRON_SECRET);
  if (denied) return denied;

  if (!isYoutubeConfigured()) {
    return Response.json({ ok: true, demo: true, message: DEMO_MODE_MESSAGE, results: [] });
  }
  const startedAt = Date.now();
  // `?full=1` rescans whole upload playlists (schedule it e.g. weekly) so videos that were rejected
  // earlier (embedding off, region-blocked, still processing) and later fixed get picked up.
  const fullScan = new URL(request.url).searchParams.get("full") === "1";
  let results: Awaited<ReturnType<typeof syncAllSources>>;
  let enrich: Awaited<ReturnType<typeof enrichMovies>> | { error: string };
  try {
    results = await syncAllSources({ fullScan });
    enrich = await enrichMovies(50).catch((e: unknown) => ({ error: e instanceof Error ? e.message : String(e) }));
  } finally {
    expireCatalog(); // also after a failure: some videos may already be written
  }
  const push = await notifyNewEpisodes().catch((e: unknown) => ({ error: e instanceof Error ? e.message : String(e) }));
  return Response.json({
    ok: results.every((r) => !r.error),
    results,
    enrich,
    push,
    tookMs: Date.now() - startedAt,
  });
}
