import { z } from "zod";

// Pure helpers (no DB / Next imports) so they are unit-testable.

/** Progress at or above this ratio counts as "finished": resume restarts at 0. */
export const FINISHED_RATIO = 0.95;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email({ error: "Email không hợp lệ" })),
  password: z.string().min(1, { error: "Vui lòng nhập mật khẩu" }).max(200),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { error: "Tên phải có ít nhất 2 ký tự" })
      .max(50, { error: "Tên tối đa 50 ký tự" }),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.email({ error: "Email không hợp lệ" }).max(200, { error: "Email quá dài" })),
    password: z
      .string()
      .min(8, { error: "Mật khẩu phải có ít nhất 8 ký tự" })
      .max(200, { error: "Mật khẩu quá dài" }),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { error: "Mật khẩu nhập lại không khớp", path: ["confirm"] });

export const movieIdSchema = z.object({ movieId: z.string().trim().min(1).max(64) });

export const progressSchema = z.object({
  movieId: z.string().trim().min(1).max(64),
  positionSec: z.number().min(0),
  durationSec: z.number().min(0),
});
export type ProgressInput = z.infer<typeof progressSchema>;

/** Parse a raw request body (JSON sent as application/json OR text/plain from sendBeacon). */
export function parseJsonBody(raw: string): unknown {
  if (!raw.trim()) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function parseProgress(raw: string) {
  return progressSchema.safeParse(parseJsonBody(raw));
}

/**
 * Normalize a reported position: prefer the player's duration, fall back to the stored one,
 * round to whole seconds and clamp the position to [0, duration].
 */
export function normalizeProgress(
  positionSec: number,
  durationSec: number,
  movieDurationSec: number,
): { positionSec: number; durationSec: number } {
  const dur = Math.max(1, Math.round(durationSec > 0 ? durationSec : movieDurationSec));
  const pos = Math.min(Math.max(0, Math.round(positionSec)), dur);
  return { positionSec: pos, durationSec: dur };
}

export function isFinished(positionSec: number, durationSec: number): boolean {
  return durationSec > 0 && positionSec / durationSec >= FINISHED_RATIO;
}

/** Resume position: 0 when nothing saved or the movie was (almost) finished. */
export function resumePosition(positionSec: number, durationSec: number): number {
  if (positionSec <= 0 || isFinished(positionSec, durationSec)) return 0;
  return positionSec;
}

export function progressPercent(positionSec: number, durationSec: number): number {
  if (durationSec <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((positionSec / durationSec) * 100)));
}

/**
 * True for a string usable as a same-site relative path: exactly one leading "/", never "//"
 * (protocol-relative), no backslash (browsers treat it as "/") and no control characters.
 */
function isPlainRelativePath(p: string): boolean {
  if (!p.startsWith("/") || p.startsWith("//")) return false;
  if (p.includes("\\")) return false;
  // Control characters (incl. tab/newline, which browsers strip) are never legitimate here.
  return !/[\u0000-\u001f\u007f]/.test(p);
}

/**
 * Only allow same-site relative paths ("/movies/x?y=1"). Anything else (absolute URLs,
 * protocol-relative "//evil", backslash tricks, dot-segment tricks like "/.//evil",
 * percent-encoded slashes/backslashes, javascript:) falls back to `fallback`.
 */
export function safeNextPath(next: unknown, fallback = "/"): string {
  if (typeof next !== "string" || next.length === 0 || next.length > 2000) return fallback;
  if (!isPlainRelativePath(next)) return fallback;
  try {
    const base = "http://cinetube.invalid";
    const url = new URL(next, base);
    if (url.origin !== base) return fallback;
    // Re-validate after normalization: "/.//evil.com", "/..//evil.com" and "/%2e//evil.com" all
    // normalize to a pathname of "//evil.com", which a browser would follow off-site.
    if (!isPlainRelativePath(url.pathname)) return fallback;
    // Reject paths that only turn dangerous once percent-decoded ("/%2F%2Fevil.com", "/%5Cevil.com").
    let decoded: string;
    try {
      decoded = decodeURIComponent(url.pathname);
    } catch {
      return fallback;
    }
    if (!isPlainRelativePath(decoded)) return fallback;
    const path = url.pathname + url.search + url.hash;
    if (!isPlainRelativePath(path)) return fallback;
    if (path === "/login" || path.startsWith("/login?") || path === "/register" || path.startsWith("/register?")) {
      return fallback;
    }
    return path;
  } catch {
    return fallback;
  }
}

/** First error message per field from a zod error. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
