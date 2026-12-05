// Guess when an ongoing series releases episodes, from when its episodes were first published. Pure.
// Times are Vietnam time (UTC+7, no daylight saving).

export type ReleaseInput = {
  videoKind: string;
  seasonFrom: number | null;
  episodeFrom: number | null;
  publishedAt: Date | null;
};

export type ScheduleGuess = {
  /** "Hằng ngày" | "Thứ 3, Thứ 6 hằng tuần" | "Khoảng 3 ngày một lần" */
  rhythm: string;
  /** Typical release hour in Vietnam time (0–23), or null when it varies too much. */
  hour: number | null;
  /** Typical number of episodes per release day (1 when single episodes). */
  perRelease: number;
  /** Expected next release, or null when unknown. */
  next: Date | null;
  /** The expected time has passed (but not so long ago that the series looks paused). */
  overdue: boolean;
};

const VN_OFFSET_MS = 7 * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;
/** Look at releases from this window only (rhythms change). */
const WINDOW_MS = 60 * DAY_MS;
const MIN_RELEASE_DAYS = 4;

export const WEEKDAY_VN = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

const vnDayIndex = (d: Date) => Math.floor((d.getTime() + VN_OFFSET_MS) / DAY_MS);
const vnWeekday = (d: Date) => new Date(d.getTime() + VN_OFFSET_MS).getUTCDay();
const vnHour = (d: Date) => new Date(d.getTime() + VN_OFFSET_MS).getUTCHours();

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Null when there is not enough recent data, or the series looks paused. */
export function guessSchedule(videos: ReleaseInput[], now: Date): ScheduleGuess | null {
  // First publication of each numbered episode (several channels upload the same one).
  const first = new Map<string, number>();
  for (const v of videos) {
    if (v.videoKind !== "EPISODE" || v.episodeFrom === null || !v.publishedAt) continue;
    const key = `${v.seasonFrom ?? 1}:${v.episodeFrom}`;
    const t = v.publishedAt.getTime();
    if (!first.has(key) || t < first.get(key)!) first.set(key, t);
  }
  const times = [...first.values()].filter((t) => t >= now.getTime() - WINDOW_MS && t <= now.getTime()).sort((a, b) => a - b);

  // Group into release days (a channel often posts 2 episodes at once).
  const days = new Map<number, number[]>();
  for (const t of times) {
    const d = vnDayIndex(new Date(t));
    days.set(d, [...(days.get(d) ?? []), t]);
  }
  const releases = [...days.entries()].sort((a, b) => a[0] - b[0]);
  if (releases.length < MIN_RELEASE_DAYS) return null;

  const gaps = releases.slice(1).map(([d], i) => d - releases[i][0]);
  const gap = median(gaps);
  const perRelease = Math.max(1, Math.round(median(releases.map(([, ts]) => ts.length))));
  const releaseTimes = releases.map(([, ts]) => new Date(ts[0]));

  const hours = releaseTimes.map(vnHour);
  const hourMedian = Math.round(median(hours));
  const hourSpread = hours.filter((h) => Math.abs(h - hourMedian) <= 2).length / hours.length;
  const hour = hourSpread >= 0.6 ? hourMedian : null;

  let rhythm: string;
  let weekdays: number[] = [];
  if (gap <= 1.2) {
    rhythm = "Hằng ngày";
  } else {
    const counts = new Array<number>(7).fill(0);
    for (const t of releaseTimes) counts[vnWeekday(t)]++;
    const ranked = counts.map((c, d) => ({ d, c })).filter((x) => x.c > 0).sort((a, b) => b.c - a.c);
    let covered = 0;
    for (const { d, c } of ranked) {
      if (c / releaseTimes.length < 0.2) break;
      weekdays.push(d);
      covered += c;
      if (covered / releaseTimes.length >= 0.8) break;
    }
    if (covered / releaseTimes.length >= 0.8 && weekdays.length <= 3 && gap >= 2) {
      weekdays = weekdays.sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)); // Monday first
      rhythm = `${weekdays.map((d) => WEEKDAY_VN[d]).join(", ")} hằng tuần`;
    } else {
      weekdays = [];
      rhythm = `Khoảng ${Math.round(gap)} ngày một lần`;
    }
  }

  // Next release: the next matching weekday (or last release + typical gap), at the typical hour.
  const lastDay = releases.at(-1)![0];
  let nextDay: number;
  if (weekdays.length > 0) {
    nextDay = lastDay + 1;
    while (!weekdays.includes(((nextDay % 7) + 4) % 7)) nextDay++; // day index 0 = 1970-01-01, a Thursday
  } else {
    nextDay = lastDay + Math.max(1, Math.round(gap));
  }
  const next = new Date(nextDay * DAY_MS - VN_OFFSET_MS + (hour ?? 12) * 3600 * 1000);

  // Silent for much longer than usual: probably paused or finished, so do not promise anything.
  const silentDays = vnDayIndex(now) - lastDay;
  if (silentDays > Math.max(7, gap * 3)) return null;
  return { rhythm, hour, perRelease, next, overdue: next.getTime() < now.getTime() };
}

/** "Thứ 6, 12/12 · khoảng 19h" in Vietnam time. */
export function formatNextRelease(next: Date, hour: number | null): string {
  const d = new Date(next.getTime() + VN_OFFSET_MS);
  const day = `${WEEKDAY_VN[d.getUTCDay()]}, ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
  return hour === null ? day : `${day} · khoảng ${hour}h`;
}
