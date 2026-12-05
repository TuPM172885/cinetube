import { timingSafeEqual } from "node:crypto";

/** Secrets shorter than this are treated as "not configured" (too easy to guess). */
export const MIN_CRON_SECRET_LENGTH = 16;

/** Placeholder values copied from docs/examples that must never unlock the cron endpoints. */
const PLACEHOLDER_SECRETS = new Set(["change-me", "changeme", "change_me", "secret", "your-secret-here"]);

/** True when CRON_SECRET is set to something usable (not empty, not a placeholder, ≥ 16 chars). */
export function isCronSecretConfigured(secret: string | null | undefined): boolean {
  const s = (secret ?? "").trim();
  return s.length >= MIN_CRON_SECRET_LENGTH && !PLACEHOLDER_SECRETS.has(s.toLowerCase());
}

/**
 * Check `Authorization: Bearer <CRON_SECRET>`. Returns an error Response to send back, or null when authorized.
 * An empty, placeholder or too-short secret disables the cron endpoints entirely (503) rather than leaving them open.
 */
export function checkCronAuth(authorization: string | null, secret: string): Response | null {
  if (!isCronSecretConfigured(secret)) {
    return Response.json(
      { error: `CRON_SECRET chưa được cấu hình (cần ≥ ${MIN_CRON_SECRET_LENGTH} ký tự, không dùng giá trị mẫu) — endpoint cron bị tắt.` },
      { status: 503 },
    );
  }
  const match = /^Bearer\s+(.+)$/i.exec(authorization?.trim() ?? "");
  if (!match || !safeEqual(match[1].trim(), secret.trim())) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: { "WWW-Authenticate": "Bearer" } });
  }
  return null;
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
