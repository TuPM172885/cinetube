import { describe, expect, it } from "vitest";
import {
  formatCompactNumber,
  formatDate,
  formatDuration,
  formatRating,
  formatTimestamp,
  formatViews,
  formatYear,
  progressRatio,
  truncate,
} from "@/lib/format";

describe("formatDuration", () => {
  it("formats minutes only under an hour", () => {
    expect(formatDuration(12 * 60)).toBe("12 phút");
    expect(formatDuration(12 * 60 + 20)).toBe("12 phút");
    expect(formatDuration(30)).toBe("1 phút");
  });
  it("formats hours and minutes", () => {
    expect(formatDuration(92 * 60)).toBe("1 giờ 32 phút");
    expect(formatDuration(2 * 3600)).toBe("2 giờ");
    expect(formatDuration(2 * 3600 + 59 * 60 + 50)).toBe("3 giờ");
  });
  it("returns empty for missing/invalid values", () => {
    expect(formatDuration(0)).toBe("");
    expect(formatDuration(-5)).toBe("");
    expect(formatDuration(null)).toBe("");
    expect(formatDuration(Number.NaN)).toBe("");
  });
});

describe("formatTimestamp", () => {
  it("formats m:ss and h:mm:ss", () => {
    expect(formatTimestamp(0)).toBe("0:00");
    expect(formatTimestamp(245)).toBe("4:05");
    expect(formatTimestamp(3723)).toBe("1:02:03");
  });
});

describe("formatYear", () => {
  it("prefers releaseYear", () => {
    expect(formatYear({ releaseYear: 2008, publishedAt: new Date("2020-01-01T00:00:00Z") })).toBe("2008");
  });
  it("falls back to the publish year", () => {
    expect(formatYear({ releaseYear: null, publishedAt: new Date("2019-06-01T00:00:00Z") })).toBe("2019");
    expect(formatYear({ publishedAt: "2015-03-02T00:00:00Z" })).toBe("2015");
  });
  it("returns empty when nothing is known", () => {
    expect(formatYear({})).toBe("");
  });
});

describe("formatViews / formatCompactNumber", () => {
  it("keeps small numbers", () => {
    expect(formatViews(0)).toBe("0 lượt xem");
    expect(formatViews(950)).toBe("950 lượt xem");
    expect(formatViews(null)).toBe("0 lượt xem");
  });
  it("uses nghìn / triệu / tỷ with a Vietnamese decimal comma", () => {
    expect(formatCompactNumber(1234)).toBe("1,2 nghìn");
    expect(formatCompactNumber(12_345)).toBe("12 nghìn");
    expect(formatViews(1_200_000)).toBe("1,2 triệu lượt xem");
    expect(formatCompactNumber(2_000_000)).toBe("2 triệu");
    expect(formatCompactNumber(345_600_000)).toBe("346 triệu");
    expect(formatCompactNumber(3_400_000_000)).toBe("3,4 tỷ");
  });
  it("promotes to the next unit instead of showing 1000", () => {
    expect(formatCompactNumber(999_999)).toBe("1 triệu");
  });
});

describe("formatRating", () => {
  it("formats one decimal with a comma", () => {
    expect(formatRating(7.84)).toBe("7,8");
    expect(formatRating(8)).toBe("8,0");
  });
  it("is empty when missing", () => {
    expect(formatRating(null)).toBe("");
    expect(formatRating(0)).toBe("");
  });
});

describe("misc helpers", () => {
  it("formatDate uses dd/mm/yyyy in UTC", () => {
    expect(formatDate(new Date("2024-03-09T23:30:00Z"))).toBe("09/03/2024");
    expect(formatDate(null)).toBe("");
  });
  it("truncate cuts on a word boundary", () => {
    expect(truncate("Một bộ phim   rất hay", 100)).toBe("Một bộ phim rất hay");
    expect(truncate("aaaa bbbb cccc dddd", 12)).toBe("aaaa bbbb…");
    expect(truncate(null, 10)).toBe("");
  });
  it("progressRatio clamps to [0,1]", () => {
    expect(progressRatio(30, 60)).toBe(0.5);
    expect(progressRatio(90, 60)).toBe(1);
    expect(progressRatio(10, 0)).toBe(0);
  });
});
