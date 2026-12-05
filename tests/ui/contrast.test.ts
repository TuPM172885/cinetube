// Guards the "easy on the eyes" palette in globals.css: readable but not harsh contrast.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "../../src/app/globals.css"), "utf8");

function token(name: string): string {
  const m = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`));
  if (!m) throw new Error(`token --color-${name} not found as a hex value`);
  return m[1];
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const backgrounds = ["background", "surface", "surface-2"];

describe("palette contrast", () => {
  it("knows the WCAG formula", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
  });

  it.each(backgrounds)("body text on %s is clear but not harsh (12–16:1)", (bg) => {
    const c = contrast(token("foreground"), token(bg));
    expect(c).toBeGreaterThanOrEqual(12);
    expect(c).toBeLessThanOrEqual(16);
  });

  it.each(backgrounds.flatMap((bg) => [["muted", bg], ["subtle", bg]]))("%s text on %s meets WCAG AA (>= 4.5:1)", (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it("text on solid accent is readable", () => {
    expect(contrast(token("accent-foreground"), token("accent"))).toBeGreaterThanOrEqual(7);
  });

  it("semantic colours stay readable on the page background", () => {
    for (const t of ["success", "warning", "danger", "info"]) {
      expect(contrast(token(t), token("background")), t).toBeGreaterThanOrEqual(4.5);
    }
  });
});
