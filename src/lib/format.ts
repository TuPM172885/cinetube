// Vietnamese display helpers. Pure functions (safe on server and client).

/** "1 giờ 32 phút", "2 giờ", "12 phút". Empty string for missing/invalid durations. */
export function formatDuration(totalSec: number | null | undefined): string {
  if (totalSec == null || !Number.isFinite(totalSec) || totalSec <= 0) return "";
  const totalMin = Math.max(1, Math.round(totalSec / 60));
  const hours = Math.floor(totalMin / 60);
  const minutes = totalMin % 60;
  if (hours === 0) return `${minutes} phút`;
  if (minutes === 0) return `${hours} giờ`;
  return `${hours} giờ ${minutes} phút`;
}

/** Player-style timestamp: "4:05", "1:02:03". */
export function formatTimestamp(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

/** Release year from TMDB when known, else the YouTube publish year. */
export function formatYear(movie: { releaseYear?: number | null; publishedAt?: Date | string | null }): string {
  if (movie.releaseYear) return String(movie.releaseYear);
  if (movie.publishedAt) {
    const d = new Date(movie.publishedAt);
    if (!Number.isNaN(d.getTime())) return String(d.getUTCFullYear());
  }
  return "";
}

/** Decimal with a Vietnamese comma, at most one fractional digit: 1.25 → "1,3", 2 → "2". */
function shortDecimal(n: number): string {
  const rounded = n < 10 ? Math.round(n * 10) / 10 : Math.round(n);
  return String(rounded).replace(".", ",");
}

const UNITS: Array<[number, string]> = [
  [1e9, "tỷ"],
  [1e6, "triệu"],
  [1e3, "nghìn"],
];

/** Compact number: 1234 → "1,2 nghìn", 1_200_000 → "1,2 triệu", 950 → "950". */
export function formatCompactNumber(n: number | null | undefined): string {
  const value = Math.max(0, Math.floor(n ?? 0));
  for (let i = 0; i < UNITS.length; i++) {
    const [size, label] = UNITS[i];
    if (value >= size) {
      const scaled = value / size;
      const rounded = scaled < 10 ? Math.round(scaled * 10) / 10 : Math.round(scaled);
      // 999_950 would round to "1000 nghìn" — promote to the next unit instead.
      if (rounded >= 1000 && i > 0) return `${shortDecimal(rounded / 1000)} ${UNITS[i - 1][1]}`;
      return `${shortDecimal(scaled)} ${label}`;
    }
  }
  return String(value);
}

/** "1,2 triệu lượt xem", "0 lượt xem". */
export function formatViews(n: number | null | undefined): string {
  return `${formatCompactNumber(n)} lượt xem`;
}

/** TMDB rating on a 10-point scale: 7.84 → "7,8". Empty when missing. */
export function formatRating(rating: number | null | undefined): string {
  if (rating == null || !Number.isFinite(rating) || rating <= 0) return "";
  return (Math.round(rating * 10) / 10).toFixed(1).replace(".", ",");
}

/** dd/mm/yyyy (UTC, so server and client agree). */
export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

/** Trim to `max` characters on a word boundary, adding an ellipsis. */
export function truncate(text: string | null | undefined, max: number): string {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/** Watched fraction in [0, 1]. */
export function progressRatio(positionSec: number, durationSec: number): number {
  if (!durationSec || durationSec <= 0) return 0;
  return Math.min(1, Math.max(0, positionSec / durationSec));
}
