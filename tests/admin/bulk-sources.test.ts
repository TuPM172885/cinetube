import { describe, expect, it } from "vitest";
import { BULK_SOURCES_MAX, parseSourceLines } from "@/components/admin/bulk-sources";

describe("parseSourceLines", () => {
  it("keeps one trimmed source per line, without blanks, comments or duplicates", () => {
    const raw = "  https://www.youtube.com/@A  \r\n\n# kênh thử\n@B # lồng tiếng\nhttps://www.youtube.com/@A\nUCxyz";
    expect(parseSourceLines(raw)).toEqual({ lines: ["https://www.youtube.com/@A", "@B", "UCxyz"], dropped: 0 });
  });

  it("does not cut URLs that contain #", () => {
    expect(parseSourceLines("https://www.youtube.com/@A#about").lines).toEqual(["https://www.youtube.com/@A#about"]);
  });

  it("caps the number of sources", () => {
    const raw = Array.from({ length: BULK_SOURCES_MAX + 5 }, (_, i) => `@kenh${i}`).join("\n");
    const r = parseSourceLines(raw);
    expect(r.lines).toHaveLength(BULK_SOURCES_MAX);
    expect(r.dropped).toBe(5);
  });
});
