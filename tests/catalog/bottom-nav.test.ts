import { describe, expect, it } from "vitest";
import { BOTTOM_TABS } from "@/components/layout/BottomNav";

const activeLabels = (pathname: string, format = "") =>
  BOTTOM_TABS.filter((t) => t.active({ pathname, format, q: "" })).map((t) => t.label);

describe("bottom nav tabs", () => {
  it("lights up exactly one tab on each main screen", () => {
    expect(activeLabels("/")).toEqual(["Trang chủ"]);
    expect(activeLabels("/", "new")).toEqual(["Tập mới"]);
    expect(activeLabels("/me/following")).toEqual(["Theo dõi"]);
    expect(activeLabels("/me")).toEqual(["Của tôi"]);
    expect(activeLabels("/me/history")).toEqual(["Của tôi"]);
  });
  it("lights up nothing elsewhere", () => {
    expect(activeLabels("/movies/abc")).toEqual([]);
    expect(activeLabels("/meow")).toEqual([]);
  });
});
