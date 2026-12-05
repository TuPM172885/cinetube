import { describe, expect, it } from "vitest";
import { cx } from "@/components/ui/cx";
import { buttonClasses } from "@/components/ui/Button";
import { badgeClasses, chipClasses } from "@/components/ui/Badge";
import { describedBy } from "@/components/ui/Input";
import { isTabActive } from "@/components/ui/Tabs";
import { DEFAULT_TOAST_MS, MAX_TOASTS, makeToast, toastReducer, type Toast } from "@/components/ui/toast-state";

describe("cx", () => {
  it("joins truthy parts only", () => {
    expect(cx("a", false, null, undefined, 0, "", "b")).toBe("a b");
    expect(cx()).toBe("");
  });
});

describe("buttonClasses", () => {
  it("defaults to primary md", () => {
    const c = buttonClasses();
    expect(c).toContain("bg-accent");
    expect(c).toContain("h-10");
  });
  it("applies variant, size and extra classes", () => {
    const c = buttonClasses({ variant: "danger", size: "icon", className: "ml-2" });
    expect(c).toContain("bg-danger-strong");
    expect(c).toContain("size-10");
    expect(c.endsWith("ml-2")).toBe(true);
    expect(c).not.toContain("bg-accent ");
  });
});

describe("badge & chip", () => {
  it("uses tone tokens, never raw palettes", () => {
    for (const tone of ["neutral", "accent", "success", "warning", "danger", "info"] as const) {
      expect(badgeClasses(tone)).not.toMatch(/(neutral|red|green|zinc|gray)-\d/);
    }
    expect(badgeClasses("success")).toContain("text-success");
  });
  it("marks the active chip", () => {
    expect(chipClasses(true)).toContain("bg-accent");
    expect(chipClasses(false)).not.toContain("bg-accent ");
  });
});

describe("describedBy", () => {
  it("prefers the error over the hint", () => {
    expect(describedBy("email", { hint: "h", error: "e" })).toBe("email-error");
    expect(describedBy("email", { hint: "h" })).toBe("email-hint");
    expect(describedBy("email", {})).toBeUndefined();
  });
});

describe("isTabActive", () => {
  it("matches exactly by default", () => {
    expect(isTabActive("/admin", { href: "/admin" })).toBe(true);
    expect(isTabActive("/admin/movies", { href: "/admin" })).toBe(false);
  });
  it("matches sub-paths with matchPrefix, without false prefixes", () => {
    expect(isTabActive("/admin/movies/1", { href: "/admin/movies", matchPrefix: true })).toBe(true);
    expect(isTabActive("/admin/movies-old", { href: "/admin/movies", matchPrefix: true })).toBe(false);
  });
});

describe("toast queue", () => {
  const t = (id: number): Toast => makeToast(id, { title: `t${id}` });

  it("fills defaults", () => {
    expect(makeToast(1, { title: "x" })).toEqual({
      id: 1,
      title: "x",
      description: undefined,
      tone: "neutral",
      durationMs: DEFAULT_TOAST_MS,
    });
    expect(makeToast(2, { title: "x", durationMs: -5 }).durationMs).toBe(0);
  });

  it("adds newest last and caps the queue", () => {
    let s: Toast[] = [];
    for (let i = 1; i <= MAX_TOASTS + 2; i++) s = toastReducer(s, { type: "add", toast: t(i) });
    expect(s).toHaveLength(MAX_TOASTS);
    expect(s[0].id).toBe(3);
    expect(s.at(-1)?.id).toBe(MAX_TOASTS + 2);
  });

  it("dismisses by id", () => {
    const s = toastReducer([t(1), t(2)], { type: "dismiss", id: 1 });
    expect(s.map((x) => x.id)).toEqual([2]);
    expect(toastReducer(s, { type: "dismiss", id: 99 })).toEqual(s);
  });
});
