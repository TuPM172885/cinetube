// Brute-force friction for login: at most MAX_FAILURES failed attempts per key (email) per WINDOW_MS.
// Stored in Postgres (LoginAttempt) so every server instance sees the same counts; the decision rules
// are the pure functions below, and the SQL in recordLoginFailure mirrors `afterFailure`.
import { db } from "@/lib/db";

export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60 * 1000;

export type AttemptWindow = { count: number; firstAt: Date };

/** Locked while the current window holds MAX_FAILURES failures. An expired window never locks. */
export function isLocked(entry: AttemptWindow | null, now: Date): boolean {
  if (!entry) return false;
  if (now.getTime() - entry.firstAt.getTime() > WINDOW_MS) return false;
  return entry.count >= MAX_FAILURES;
}

/** The window after one more failure: a new window when there is none or it expired, else count + 1. */
export function afterFailure(entry: AttemptWindow | null, now: Date): AttemptWindow {
  if (!entry || now.getTime() - entry.firstAt.getTime() > WINDOW_MS) return { count: 1, firstAt: now };
  return { count: entry.count + 1, firstAt: entry.firstAt };
}

export async function isLoginLocked(key: string, now = new Date()): Promise<boolean> {
  const entry = await db.loginAttempt.findUnique({ where: { key }, select: { count: true, firstAt: true } });
  return isLocked(entry, now);
}

export async function recordLoginFailure(key: string, now = new Date()): Promise<void> {
  const expiredBefore = new Date(now.getTime() - WINDOW_MS);
  // One atomic statement, so concurrent failures on different instances are all counted.
  await db.$executeRaw`
    INSERT INTO "LoginAttempt" ("key", "count", "firstAt") VALUES (${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count"   = CASE WHEN "LoginAttempt"."firstAt" < ${expiredBefore} THEN 1 ELSE "LoginAttempt"."count" + 1 END,
      "firstAt" = CASE WHEN "LoginAttempt"."firstAt" < ${expiredBefore} THEN ${now} ELSE "LoginAttempt"."firstAt" END`;
  // Occasionally drop long-expired rows so the table stays small.
  if (Math.random() < 0.02) {
    await db.loginAttempt.deleteMany({ where: { firstAt: { lt: new Date(now.getTime() - 24 * 3600 * 1000) } } });
  }
}

export async function clearLoginFailures(key: string): Promise<void> {
  await db.loginAttempt.deleteMany({ where: { key } });
}
