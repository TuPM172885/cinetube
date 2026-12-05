// POST /api/tick — pinged by <LazyCronPing /> on page views. Runs the RSS check in the background
// (after the response) when the last run is older than RSS_INTERVAL_MS; otherwise does nothing.
// Public on purpose: the DB claim limits it to one run per interval however often it is called.
import { after } from "next/server";
import { isYoutubeConfigured } from "@/lib/sync";
import { claimJobRun, RSS_INTERVAL_MS, RSS_JOB, runRssJob } from "@/lib/sync/lazy-cron";
import { expireCatalog } from "@/lib/catalog-cache";

export const maxDuration = 120;

export async function POST() {
  if (!isYoutubeConfigured()) return new Response(null, { status: 204 });
  let claimed = false;
  try {
    claimed = await claimJobRun(RSS_JOB, RSS_INTERVAL_MS);
  } catch (e) {
    console.error("[tick] claim failed:", e instanceof Error ? e.message : e);
  }
  if (claimed) {
    after(async () => {
      try {
        const r = await runRssJob();
        console.log(`[tick] rss: ${r.sources} sources, ${r.added} added, ${r.errors.length} errors, ${r.tookMs}ms`);
      } catch (e) {
        console.error("[tick] rss failed:", e instanceof Error ? e.message : e);
      } finally {
        expireCatalog();
      }
    });
  }
  return new Response(null, { status: claimed ? 202 : 204 });
}
