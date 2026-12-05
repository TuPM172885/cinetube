import { describe, expect, it } from "vitest";
import { parseIsoDuration } from "@/lib/youtube/duration";
import { slugify, uniqueSlug } from "@/lib/slug";

describe("parseIsoDuration", () => {
  it.each([
    ["PT1H32M5S", 5525],
    ["PT45S", 45],
    ["PT10M", 600],
    ["PT2H", 7200],
    ["P1DT2H3M4S", 93784],
    ["P0D", 0],
    ["PT0S", 0],
    ["pt1m30s", 90],
    ["P1W", 604800],
  ])("%s -> %i", (iso, sec) => {
    expect(parseIsoDuration(iso)).toBe(sec);
  });

  it.each(["", "P", "PT", "1H", "PTxM", "garbage"])("invalid %j -> null", (iso) => {
    expect(parseIsoDuration(iso)).toBeNull();
  });
  it("handles null/undefined", () => {
    expect(parseIsoDuration(undefined)).toBeNull();
    expect(parseIsoDuration(null)).toBeNull();
  });
});

describe("slugify", () => {
  it("strips Vietnamese diacritics and đ", () => {
    expect(slugify("Đất Rừng Phương Nam")).toBe("dat-rung-phuong-nam");
    expect(slugify("Hoạt hình: Người Nhện & Bạn Bè!")).toBe("hoat-hinh-nguoi-nhen-va-ban-be");
    expect(slugify("Ông Ngoại Tuổi 30 (2018) [Full HD]")).toBe("ong-ngoai-tuoi-30-2018-full-hd");
  });
  it("collapses separators and trims dashes", () => {
    expect(slugify("  --Hello   World--  ")).toBe("hello-world");
  });
  it("returns empty for symbol-only titles", () => {
    expect(slugify("!!! ??? ...")).toBe("");
    expect(slugify("映画")).toBe("");
  });
  it("cuts long slugs on a word boundary", () => {
    const s = slugify("một hai ba bốn năm sáu bảy tám chín mười ".repeat(5), 30);
    expect(s.length).toBeLessThanOrEqual(30);
    expect(s.endsWith("-")).toBe(false);
  });
});

describe("uniqueSlug", () => {
  it("appends a counter when taken", async () => {
    const taken = new Set(["sintel", "sintel-2"]);
    expect(await uniqueSlug("Sintel", async (s) => taken.has(s))).toBe("sintel-3");
    expect(await uniqueSlug("Spring", async (s) => taken.has(s))).toBe("spring");
  });
  it("falls back when the title has no usable characters", async () => {
    expect(await uniqueSlug("映画", async () => false, "AbC_123-xyz")).toBe("abc-123-xyz");
  });
});
