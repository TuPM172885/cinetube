// Visit-triggered RSS job: the atomic claim SQL and the shared job runner, against a fake DB.
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ raw: [] as unknown[][], changed: 1, rss: vi.fn(), push: vi.fn() }));

vi.mock("@/lib/db", () => ({
  db: {
    $executeRaw: async (strings: TemplateStringsArray, ...values: unknown[]) => {
      state.raw.push([strings.join("?"), ...values]);
      return state.changed;
    },
  },
}));
vi.mock("@/lib/sync", () => ({ checkRssFeeds: state.rss }));
vi.mock("@/lib/push", () => ({ notifyNewEpisodes: state.push }));

const { claimJobRun, markJobRun, runRssJob, RSS_INTERVAL_MS } = await import("@/lib/sync/lazy-cron");

const now = new Date("2026-12-06T10:00:00Z");

describe("lazy cron", () => {
  beforeEach(() => {
    state.raw = [];
    state.changed = 1;
    state.rss.mockReset();
    state.push.mockReset();
  });

  it("claims with one conditional upsert and reports whether this caller won", async () => {
    await expect(claimJobRun("rss", RSS_INTERVAL_MS, now)).resolves.toBe(true);
    const [sql, ...values] = state.raw[0] as [string, ...unknown[]];
    expect(sql).toContain('INSERT INTO "CronState"');
    expect(sql).toContain('ON CONFLICT ("key") DO UPDATE');
    expect(sql).toContain('WHERE "CronState"."lastRunAt" <');
    expect(values).toEqual(["rss", now, new Date(now.getTime() - RSS_INTERVAL_MS)]);

    state.changed = 0; // another instance ran it recently
    await expect(claimJobRun("rss", RSS_INTERVAL_MS, now)).resolves.toBe(false);
  });

  it("marks a run unconditionally", async () => {
    await markJobRun("rss", now);
    const [sql] = state.raw[0] as [string];
    expect(sql).not.toContain("WHERE");
  });

  it("runs the RSS check then push, and survives a push failure", async () => {
    state.rss.mockResolvedValue({ sources: 2, newIds: 3, added: 1, skipped: 2, errors: [] });
    state.push.mockRejectedValue(new Error("vapid"));
    const r = await runRssJob();
    expect(r).toMatchObject({ sources: 2, added: 1, push: { error: "vapid" } });
    expect(typeof r.tookMs).toBe("number");
  });
});
