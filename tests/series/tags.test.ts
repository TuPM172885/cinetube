import { describe, expect, it } from "vitest";
import { TAG_GROUP } from "@/lib/constants";
import {
  cardTags,
  matchesTagFilter,
  matchTags,
  normalizeTagText,
  parseTagParam,
  seriesTagText,
  sortTagSlugs,
  TAG_DEFS,
} from "@/lib/series/tags";

describe("TAG_DEFS", () => {
  it("has unique slugs, 7 world and 11 motif labels", () => {
    expect(new Set(TAG_DEFS.map((t) => t.slug)).size).toBe(TAG_DEFS.length);
    expect(TAG_DEFS.filter((t) => t.group === TAG_GROUP.WORLD)).toHaveLength(7);
    expect(TAG_DEFS.filter((t) => t.group === TAG_GROUP.TROPE)).toHaveLength(11);
  });

  it("world labels come first", () => {
    const firstTrope = TAG_DEFS.findIndex((t) => t.group === TAG_GROUP.TROPE);
    expect(TAG_DEFS.slice(firstTrope).every((t) => t.group === TAG_GROUP.TROPE)).toBe(true);
  });
});

describe("matchTags", () => {
  // Real titles from the Thảo Lác channel (2026-12).
  it.each([
    ["3 GIỜ | Tạp Dịch Bến Tàu - Hệ Thống Tích Lũy Cường Hóa Võ Thuật - Âm Thầm Trở Thành Vô Địch", ["vo-hiep", "nghich-tap", "he-thong", "an-minh"]],
    ["8 GIỜ THỎA MÃN | Lật Thẻ Nâng Cấp Xe Nát Thành Pháo Đài Bất Khả Xâm Phạm Vào Ngày Tận Thế", ["mat-the", "he-thong", "xay-dung"]],
    ["Phần 6 | Xuyên Làm Con Rể Ngốc Nhà Vương Gia, Ta Không Thể Giấu Tài Năng Của Mình Được Nữa", ["co-dai", "an-minh", "xuyen-khong", "chang-re"]],
    ["6 GIỜ | Thần Độc SSS+ Người Chơi Mới Vô Tình Kích Hoạt Thuộc Tính Ẩn Sát Thương Tích Lũy Độc Tố", ["vong-du"]],
    ["4 GIỜ | Hồ Lô Luyện Phế Đan - Tạp Dịch Bát Linh Căn Âm Thầm Tu Thành Đại Năng Vô Địch", ["tu-tien", "nghich-tap", "an-minh", "luyen-dan"]],
  ])("%s", (title, expected) => {
    expect(matchTags(seriesTagText({ title }))).toEqual(expected);
  });

  it("matches whole words only", () => {
    // "đang" must not hit the "đan" (pill) keyword, nor "vuarg" the "vua" keyword.
    expect(matchTags("Đang tải video vuarg")).toEqual([]);
    expect(matchTags("Thần đan")).toContain("luyen-dan");
  });

  it("is case and Unicode-normalization insensitive", () => {
    const nfd = "HỆ THỐNG ĐIỂM DANH".normalize("NFD");
    expect(matchTags(nfd)).toEqual(["he-thong"]);
  });

  it("reads aliases and video titles too", () => {
    const text = seriesTagText({ title: "Phiêu Miểu Tông", aliases: ["Tông Chủ Vô Địch"], videoTitles: ["Phần 9 | Mạt Thế Đến"] });
    expect(matchTags(text)).toEqual(["tu-tien", "mat-the", "su-do"]);
  });
});

describe("normalizeTagText", () => {
  it("pads with spaces and folds punctuation", () => {
    expect(normalizeTagText("Tu Tiên - Hệ Thống!")).toBe(" tu tiên hệ thống ");
  });
});

describe("cardTags / sortTagSlugs", () => {
  it("keeps at most one world and one motif label", () => {
    expect(cardTags(["he-thong", "luyen-dan", "co-dai", "tu-tien"]).map((t) => t.slug)).toEqual(["tu-tien", "he-thong"]);
    expect(cardTags(["he-thong"]).map((t) => t.slug)).toEqual(["he-thong"]);
  });

  it("drops unknown and duplicate slugs", () => {
    expect(sortTagSlugs(["he-thong", "x", "tu-tien", "he-thong"])).toEqual(["tu-tien", "he-thong"]);
  });
});

describe("parseTagParam", () => {
  it("accepts comma lists and repeated params", () => {
    expect(parseTagParam("he-thong,TU-TIEN,nope")).toEqual(["tu-tien", "he-thong"]);
    expect(parseTagParam(["mat-the", "vong-du"])).toEqual(["vong-du", "mat-the"]);
    expect(parseTagParam(undefined)).toEqual([]);
  });
});

describe("matchesTagFilter", () => {
  const tags = ["tu-tien", "he-thong", "nghich-tap"];
  it("no selection matches everything", () => expect(matchesTagFilter([], [])).toBe(true));
  it("OR inside a group", () => {
    expect(matchesTagFilter(tags, ["tu-tien", "vo-hiep"])).toBe(true);
    expect(matchesTagFilter(tags, ["co-dai", "vo-hiep"])).toBe(false);
  });
  it("AND across groups", () => {
    expect(matchesTagFilter(tags, ["tu-tien", "he-thong"])).toBe(true);
    expect(matchesTagFilter(tags, ["tu-tien", "chang-re"])).toBe(false);
    expect(matchesTagFilter(tags, ["co-dai", "tu-tien", "chang-re", "he-thong"])).toBe(true);
  });
});
