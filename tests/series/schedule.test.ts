import { describe, expect, it } from "vitest";
import { formatNextRelease, guessSchedule, type ReleaseInput } from "@/lib/series/schedule";

/** A Vietnam-time instant: 2026-12-dd hh:00 (+07:00). */
const vn = (month: number, day: number, hour = 19) => new Date(Date.UTC(2026, month - 1, day, hour - 7));
const ep = (n: number, at: Date, season = 1): ReleaseInput => ({ videoKind: "EPISODE", seasonFrom: season, episodeFrom: n, publishedAt: at });

describe("guessSchedule", () => {
  it("finds a twice-weekly rhythm and the next release day", () => {
    // Tuesdays and Fridays at 19h, Nov 3 → Dec 1 2026 (Nov 3 is a Tuesday).
    const days = [3, 6, 10, 13, 17, 20, 24, 27];
    const videos = days.map((d, i) => ep(i + 1, vn(11, d)));
    videos.push(ep(9, vn(12, 1)));
    const g = guessSchedule(videos, vn(12, 2, 10))!;
    expect(g.rhythm).toBe("Thứ 3, Thứ 6 hằng tuần");
    expect(g.hour).toBe(19);
    expect(g.perRelease).toBe(1);
    expect(formatNextRelease(g.next!, g.hour)).toBe("Thứ 6, 4/12 · khoảng 19h");
    expect(g.overdue).toBe(false);
  });

  it("detects daily releases of two episodes, using the first upload of each episode", () => {
    const videos: ReleaseInput[] = [];
    for (let d = 20; d <= 30; d++) {
      videos.push(ep((d - 20) * 2 + 1, vn(11, d, 20)), ep((d - 20) * 2 + 2, vn(11, d, 20)));
      videos.push(ep((d - 20) * 2 + 1, vn(11, d, 23))); // a re-upload by another channel, later
    }
    const g = guessSchedule(videos, vn(11, 30, 22))!;
    expect(g.rhythm).toBe("Hằng ngày");
    expect(g.perRelease).toBe(2);
    expect(g.hour).toBe(20);
  });

  it("falls back to an interval when weekdays are irregular", () => {
    const days = [1, 4, 7, 10, 13, 16, 19, 22]; // every 3 days: the weekday keeps moving
    const videos = days.map((d, i) => ep(i + 1, vn(11, d, 8 + (i % 2) * 12)));
    const g = guessSchedule(videos, vn(11, 23))!;
    expect(g.rhythm).toBe("Khoảng 3 ngày một lần");
    expect(g.hour).toBeNull();
  });

  it("returns null with too little data or when the series has gone quiet", () => {
    expect(guessSchedule([ep(1, vn(11, 1)), ep(2, vn(11, 4)), ep(3, vn(11, 7))], vn(11, 8))).toBeNull();
    const weekly = [1, 8, 15, 22].map((d, i) => ep(i + 1, vn(11, d)));
    expect(guessSchedule(weekly, vn(11, 24))).not.toBeNull();
    expect(guessSchedule(weekly, vn(12, 25))).toBeNull(); // silent for over a month
  });

  it("ignores compilations and unnumbered videos", () => {
    const comp: ReleaseInput = { videoKind: "COMPILATION", seasonFrom: 1, episodeFrom: 1, publishedAt: vn(11, 2) };
    const g = guessSchedule([comp, ...[3, 10, 17, 24].map((d, i) => ep(i + 1, vn(11, d)))], vn(11, 25))!;
    expect(g.rhythm).toBe("Thứ 3 hằng tuần");
    expect(g.overdue).toBe(false);
    expect(formatNextRelease(g.next!, g.hour)).toBe("Thứ 3, 1/12 · khoảng 19h");
  });
});
