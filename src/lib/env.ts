import { z } from "zod";

// Server-only configuration. Optional keys let the app run in demo mode
// (seeded data, no YouTube/TMDB/AI calls) when they are absent.
const schema = z.object({
  DATABASE_URL: z.string().min(1),
  YOUTUBE_API_KEY: z.string().optional().default(""),
  TMDB_API_KEY: z.string().optional().default(""),
  ANTHROPIC_API_KEY: z.string().optional().default(""),
  /** Videos shorter than this are skipped by the sync (trailers, clips). */
  MIN_MOVIE_DURATION_MIN: z.coerce.number().int().nonnegative().default(40),
  /** Country used for region-block checks, ISO 3166-1 alpha-2. */
  APP_REGION: z.string().length(2).default("VN"),
  /** Shared secret for /api/cron/* (>= 16 chars, not a placeholder; empty = cron disabled). Admins: `npm run admin:promote`. */
  CRON_SECRET: z.string().optional().default(""),
  /** Public base URL, used for canonical links, Open Graph images, sitemap.xml and robots.txt. */
  SITE_URL: z.string().url().default("http://localhost:3000"),
  /** Where copyright owners send takedown requests (shown on /ban-quyen). Empty = only the generic notice. */
  CONTACT_EMAIL: z.union([z.literal(""), z.string().email()]).optional().default(""),
  /** Web push (GĐ3) VAPID key pair from `npm run push:keys`. Both empty = notifications off. */
  VAPID_PUBLIC_KEY: z.string().trim().optional().default(""),
  VAPID_PRIVATE_KEY: z.string().trim().optional().default(""),
  /** Contact for push services: "mailto:…" or an https URL. Empty = mailto:CONTACT_EMAIL, else SITE_URL. */
  VAPID_SUBJECT: z
    .union([z.literal(""), z.string().trim().regex(/^(mailto:|https:\/\/)/, { error: "VAPID_SUBJECT phải bắt đầu bằng mailto: hoặc https://" })])
    .optional()
    .default(""),
});

export const env = schema.parse(process.env);
