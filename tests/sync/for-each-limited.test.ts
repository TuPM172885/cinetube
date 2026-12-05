import { describe, expect, it } from "vitest";
import { forEachLimited } from "@/lib/sync/plan";

const tick = () => new Promise((r) => setTimeout(r, 1));

describe("forEachLimited", () => {
  it("runs every item with at most `limit` in flight", async () => {
    let inFlight = 0;
    let peak = 0;
    const seen: number[] = [];
    const r = await forEachLimited([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
      inFlight++;
      peak = Math.max(peak, inFlight);
      await tick();
      seen.push(n);
      inFlight--;
    });
    expect(r.notStarted).toBe(0);
    expect(seen.sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(peak).toBe(3);
  });

  it("stops starting items once shouldStop is true and counts the rest", async () => {
    const done: number[] = [];
    const r = await forEachLimited(
      [1, 2, 3, 4, 5],
      1,
      async (n) => {
        done.push(n);
      },
      () => done.length >= 2,
    );
    expect(done).toEqual([1, 2]);
    expect(r.notStarted).toBe(3);
  });

  it("handles an empty list", async () => {
    await expect(forEachLimited([], 4, async () => {})).resolves.toEqual({ notStarted: 0 });
  });
});
