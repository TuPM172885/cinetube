import { mkdirSync, writeFileSync } from "node:fs";
import { test } from "@playwright/test";
import { VIEWPORTS, discoverTargets } from "./pages";

/**
 * Load metrics on a throttled phone, close to Lighthouse's mobile profile (slow 4G, 4x slower CPU),
 * cold cache for every page. Prints a table and writes e2e-results/perf.json. It reports rather than
 * fails: against a local `next start` the server time includes the trip to the database from this
 * machine, so compare runs with each other, not with the thresholds alone.
 *
 * Thresholds ("good" in Core Web Vitals): LCP ≤ 2.5 s, CLS ≤ 0.1.
 */
const SLOW_4G = { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 };
const CPU_SLOWDOWN = 4;

type Row = { page: string; path: string; ttfb: number; fcp: number; lcp: number; lcpElement: string; cls: number; kb: number; jsKb: number };

test.use({ ...VIEWPORTS.phone, viewport: { width: VIEWPORTS.phone.width, height: VIEWPORTS.phone.height } });

test("load metrics on a throttled phone", async ({ browser, page }) => {
  test.setTimeout(5 * 60_000);
  const targets = await discoverTargets(page);
  const rows: Row[] = [];

  for (const t of targets) {
    const ctx = await browser.newContext({ ...VIEWPORTS.phone, viewport: { width: VIEWPORTS.phone.width, height: VIEWPORTS.phone.height }, locale: "vi-VN", serviceWorkers: "block" });
    const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", SLOW_4G);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU_SLOWDOWN });

    // Collect LCP and layout shifts from the very first paint.
    await p.addInitScript(() => {
      const w = window as unknown as { __lcp: { t: number; el: string }; __cls: number };
      w.__lcp = { t: 0, el: "" };
      w.__cls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as (PerformanceEntry & { element?: Element | null })[]) {
          const el = e.element;
          const src = el instanceof HTMLImageElement ? el.currentSrc : "";
          const w2 = src ? new URL(src).searchParams.get("w") : null;
          const fp = el?.getAttribute("fetchpriority");
          w.__lcp = { t: e.startTime, el: el ? `${el.tagName.toLowerCase()}${w2 ? ` w=${w2}` : ""}${fp ? ` ${fp}` : ""}${el.closest("section")?.getAttribute("aria-label") ? ` in "${el.closest("section")!.getAttribute("aria-label")!.slice(0, 20)}"` : ""}` : "" };
        }
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
          if (!e.hadRecentInput) w.__cls += e.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });

    await p.goto(t.path, { waitUntil: "load", timeout: 120_000 });
    await p.waitForTimeout(3000); // late images and hydration shifts

    const m = await p.evaluate(() => {
      const w = window as unknown as { __lcp: { t: number; el: string }; __cls: number };
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
      const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
      const res = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      const bytes = res.reduce((s, r) => s + r.transferSize, nav.transferSize);
      const js = res.filter((r) => r.initiatorType === "script" || r.name.endsWith(".js")).reduce((s, r) => s + r.transferSize, 0);
      return { ttfb: nav.responseStart, fcp, lcp: w.__lcp.t, lcpElement: w.__lcp.el, cls: w.__cls, bytes, js };
    });
    rows.push({
      page: t.name,
      path: t.path,
      ttfb: Math.round(m.ttfb),
      fcp: Math.round(m.fcp),
      lcp: Math.round(m.lcp),
      lcpElement: m.lcpElement,
      cls: Number(m.cls.toFixed(3)),
      kb: Math.round(m.bytes / 1024),
      jsKb: Math.round(m.js / 1024),
    });
    await ctx.close();
  }

  console.table(rows.map((r) => ({ page: r.page, ttfb: r.ttfb, fcp: r.fcp, lcpElement: r.lcpElement, kb: r.kb, jsKb: r.jsKb, lcp: `${r.lcp}${r.lcp > 2500 ? " ⚠" : ""}`, cls: `${r.cls}${r.cls > 0.1 ? " ⚠" : ""}` })));
  mkdirSync("e2e-results", { recursive: true });
  writeFileSync("e2e-results/perf.json", JSON.stringify({ at: new Date().toISOString(), network: "slow-4g", cpuSlowdown: CPU_SLOWDOWN, rows }, null, 2));
});
