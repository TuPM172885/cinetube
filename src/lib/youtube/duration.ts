/**
 * Parse an ISO-8601 duration as returned by YouTube (`contentDetails.duration`), e.g. "PT1H32M5S",
 * "P1DT2H", "PT45S", "P0D". Returns whole seconds, or null when the string is not a valid duration.
 */
export function parseIsoDuration(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const m = /^P(?:(\d+(?:\.\d+)?)W)?(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(
    iso.trim().toUpperCase(),
  );
  if (!m) return null;
  // "P" or "PT" alone is not valid.
  if (m.slice(1).every((g) => g === undefined)) return null;
  const [w, d, h, min, s] = m.slice(1).map((g) => (g ? Number(g) : 0));
  return Math.round(w * 604800 + d * 86400 + h * 3600 + min * 60 + s);
}
