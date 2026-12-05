// Visit-triggered RSS check ("lazy cron"). Vercel Hobby crons run at most daily and there is no
// background process on serverless, so page views ping POST /api/tick and, at most once per
// RSS_INTERVAL_MS across all instances, that request runs the RSS check after its response is sent.
// The external hourly trigger (/api/cron/rss) and the daily Vercel cron still work alongside it.
import { db } from "@/lib/db";
import { notifyNewEpisodes } from "@/lib/push";
import { checkRssFeeds } from "@/lib/sync";

export const RSS_JOB = "rss";
/** Slightly under an hour, so a page view every hour is enough to keep the check hourly. */
export const RSS_INTERVAL_MS = 55 * 60 * 1000;

/**
 * Atomically claim a run of `key`: true for exactly one caller once `intervalMs` has passed since the
 * last run (or when it never ran). The conditional upsert is one statement, so concurrent callers on
 * different instances cannot both win.
 */
export async function claimJobRun(key: string, intervalMs: number, now = new Date()): Promise<boolean> {
  const dueBefore = new Date(now.getTime() - intervalMs);
  const changed = await db.$executeRaw`
    INSERT INTO "CronState" ("key", "lastRunAt") VALUES (${key}, ${now})
    ON CONFLICT ("key") DO UPDATE SET "lastRunAt" = EXCLUDED."lastRunAt"
    WHERE "CronState"."lastRunAt" < ${dueBefore}`;
  return changed > 0;
}

/** Record a run that happened another way (the authenticated cron), so visits don't repeat it right away. */
export async function markJobRun(key: string, now = new Date()): Promise<void> {
  await db.$executeRaw`
    INSERT INTO "CronState" ("key", "lastRunAt") VALUES (${key}, ${now})
    ON CONFLICT ("key") DO UPDATE SET "lastRunAt" = EXCLUDED."lastRunAt"`;
}

/** The RSS check plus web push for episodes that became public; shared by the cron route and /api/tick. */
export async function runRssJob() {
  const startedAt = Date.now();
  const result = await checkRssFeeds();
  const push = await notifyNewEpisodes().catch((e: unknown) => ({ error: e instanceof Error ? e.message : String(e) }));
  return { ...result, push, tookMs: Date.now() - startedAt };
}
