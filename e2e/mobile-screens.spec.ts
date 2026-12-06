import { expect, test } from "@playwright/test";
import { VIEWPORTS, discoverTargets, horizontalOverflow } from "./pages";

/**
 * Full-page screenshots of the main screens on a phone and a tablet, written to
 * e2e-results/screens/<viewport>-<screen>.png for a visual pass after UI changes. Each screen also
 * fails if it scrolls sideways, and the phone run opens the filter sheet and the search sheet.
 */
const OUT = "e2e-results/screens";

for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  test.describe(vpName, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.deviceScaleFactor, isMobile: vp.isMobile, hasTouch: vp.hasTouch });

    test("main screens", async ({ page }) => {
      const targets = await discoverTargets(page);
      for (const t of targets) {
        await page.goto(t.path, { waitUntil: "networkidle" });
        await page.evaluate(() => document.fonts.ready);
        expect.soft(await horizontalOverflow(page), `${t.name} scrolls sideways`).toBeLessThanOrEqual(0);
        await page.screenshot({ path: `${OUT}/${vpName}-${t.name}.png`, fullPage: true, animations: "disabled" });
      }
    });

    if (vpName === "phone") {
      test("filter and search sheets", async ({ page }) => {
        await page.goto("/", { waitUntil: "networkidle" });

        await page.getByRole("button", { name: "Bộ lọc" }).click();
        const filters = page.getByRole("dialog", { name: "Bộ lọc" });
        await expect(filters).toBeVisible();
        await page.screenshot({ path: `${OUT}/${vpName}-filter-sheet.png`, animations: "disabled" });
        await page.getByRole("button", { name: "Đóng bộ lọc" }).click();
        await expect(filters).toBeHidden();

        await page.getByRole("button", { name: "Tìm kiếm" }).click();
        const search = page.getByRole("dialog", { name: "Tìm phim" });
        await expect(search).toBeVisible();
        await expect(page.locator("#bottom-search")).toBeFocused();
        await page.screenshot({ path: `${OUT}/${vpName}-search-sheet.png`, animations: "disabled" });
      });

      test("bottom nav tap targets are at least 44px", async ({ page }) => {
        await page.goto("/");
        const nav = page.getByRole("navigation", { name: "Điều hướng nhanh" });
        // Visible tabs only (the closed search dialog's buttons live inside the nav too).
        const boxes = await nav.locator("a:visible, button:visible").evaluateAll((els) =>
          els.map((el) => {
            const r = el.getBoundingClientRect();
            return { label: el.textContent?.trim(), w: r.width, h: r.height };
          }),
        );
        expect(boxes.length).toBeGreaterThan(0);
        for (const b of boxes) expect.soft(Math.min(b.w, b.h), `${b.label}`).toBeGreaterThanOrEqual(44);
      });
    }
  });
}
