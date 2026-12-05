import { describe, expect, it } from "vitest";
import { hiddenKindLabel, publishBlockReason } from "@/components/admin/movie-rules";

const ok = { status: "HIDDEN", embeddable: true, blockedRegions: "[]" };

describe("publishBlockReason (admin 'Hiện' guard)", () => {
  it("allows a playable hidden movie", () => {
    expect(publishBlockReason(ok, "VN")).toBeNull();
    expect(publishBlockReason({ ...ok, blockedRegions: '["DE","US"]' }, "VN")).toBeNull();
  });

  it("refuses REMOVED movies", () => {
    expect(publishBlockReason({ ...ok, status: "REMOVED" }, "VN")).toMatch(/gỡ trên YouTube/);
  });

  it("refuses non-embeddable movies", () => {
    expect(publishBlockReason({ ...ok, embeddable: false }, "VN")).toMatch(/nhúng/);
  });

  it("refuses movies blocked in the app region (case-insensitive)", () => {
    expect(publishBlockReason({ ...ok, blockedRegions: '["vn"]' }, "VN")).toMatch(/VN/);
    expect(publishBlockReason({ ...ok, blockedRegions: '["VN"]' }, "vn")).toMatch(/VN/);
  });

  it("tolerates malformed blockedRegions JSON", () => {
    expect(publishBlockReason({ ...ok, blockedRegions: "not json" }, "VN")).toBeNull();
  });
});

describe("hiddenKindLabel", () => {
  it("distinguishes manual vs automatic hiding", () => {
    expect(hiddenKindLabel({ status: "HIDDEN", hiddenByAdmin: true })).toBe("Ẩn thủ công");
    expect(hiddenKindLabel({ status: "HIDDEN", hiddenByAdmin: false })).toBe("Ẩn tự động");
    expect(hiddenKindLabel({ status: "ACTIVE", hiddenByAdmin: false })).toBeNull();
    expect(hiddenKindLabel({ status: "REMOVED", hiddenByAdmin: false })).toBeNull();
  });
});
