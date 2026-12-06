import type { Page } from "@playwright/test";

/** Phone and tablet sizes the site is checked at (Chromium with touch + mobile viewport). */
export const VIEWPORTS = {
  phone: { width: 375, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  tablet: { width: 768, height: 1024, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
} as const;

export type Target = { name: string; path: string };

/**
 * The main public screens. Movie and series pages are picked from the home page's own links, so
 * the checks follow whatever is in the catalog instead of a hard-coded slug.
 */
export async function discoverTargets(page: Page): Promise<Target[]> {
  const links = async (path: string) => {
    await page.goto(path);
    return page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href") ?? ""));
  };
  const isMovie = (h: string) => /^\/movies\/[^/#?]+$/.test(h);
  const home = await links("/");
  const series = home.find((h) => /^\/series\/[^/#?]+$/.test(h));
  // The home page lists series; an episode's watch page is one click further.
  const movie = home.find(isMovie) ?? (series ? (await links(series)).find(isMovie) : undefined);
  const targets: Target[] = [
    { name: "home", path: "/" },
    { name: "new-episodes", path: "/?format=new" },
  ];
  if (series) targets.push({ name: "series", path: series });
  if (movie) targets.push({ name: "watch", path: movie });
  return targets;
}

/** True when something on the page is wider than the screen (sideways scrolling on a phone). */
export async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}
