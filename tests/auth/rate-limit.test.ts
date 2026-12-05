// Login rate limit: the pure window rules, plus the DB wrapper against a fake client.
import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({
  rows: new Map<string, { count: number; firstAt: Date }>(),
  raw: [] as unknown[][],
}));

vi.mock("@/lib/db", () => ({
  db: {
    loginAttempt: {
      findUnique: async ({ where }: { where: { key: string } }) => store.rows.get(where.key) ?? null,
      deleteMany: async ({ where }: { where: { key?: string } }) => {
        if (where.key) store.rows.delete(where.key);
        return { count: 0 };
      },
    },
    $executeRaw: async (strings: TemplateStringsArray, ...values: unknown[]) => {
      store.raw.push([strings.join("?"), ...values]);
      return 1;
    },
  },
}));

const { MAX_FAILURES, WINDOW_MS, afterFailure, clearLoginFailures, isLocked, isLoginLocked, recordLoginFailure } = await import(
  "@/lib/auth/rate-limit"
);

const t0 = new Date("2026-12-05T10:00:00Z");
const at = (ms: number) => new Date(t0.getTime() + ms);

describe("login rate limit rules", () => {
  it("locks after MAX_FAILURES failures within the window and unlocks after it", () => {
    let w: ReturnType<typeof afterFailure> | null = null;
    for (let i = 0; i < MAX_FAILURES - 1; i++) w = afterFailure(w, t0);
    expect(isLocked(w, t0)).toBe(false);
    w = afterFailure(w, at(1000));
    expect(w).toEqual({ count: MAX_FAILURES, firstAt: t0 });
    expect(isLocked(w, at(2000))).toBe(true);
    expect(isLocked(w, at(WINDOW_MS + 1))).toBe(false);
  });

  it("starts a new window when the old one expired", () => {
    const old = { count: 9, firstAt: t0 };
    expect(afterFailure(old, at(WINDOW_MS + 5))).toEqual({ count: 1, firstAt: at(WINDOW_MS + 5) });
    expect(isLocked(null, t0)).toBe(false);
  });
});

describe("login rate limit storage", () => {
  beforeEach(() => {
    store.rows.clear();
    store.raw = [];
  });

  it("reads the shared row to decide, and clears it on success", async () => {
    store.rows.set("a@b.vn", { count: MAX_FAILURES, firstAt: t0 });
    await expect(isLoginLocked("a@b.vn", at(1000))).resolves.toBe(true);
    await expect(isLoginLocked("other@b.vn", at(1000))).resolves.toBe(false);
    await clearLoginFailures("a@b.vn");
    await expect(isLoginLocked("a@b.vn", at(1000))).resolves.toBe(false);
  });

  it("counts a failure with one atomic upsert that resets expired windows", async () => {
    await recordLoginFailure("a@b.vn", t0);
    expect(store.raw).toHaveLength(1);
    const [sql, ...values] = store.raw[0] as [string, ...unknown[]];
    expect(sql).toContain('INSERT INTO "LoginAttempt"');
    expect(sql).toContain('ON CONFLICT ("key") DO UPDATE');
    expect(values).toContain("a@b.vn");
    expect(values).toContainEqual(new Date(t0.getTime() - WINDOW_MS)); // the expiry cut-off
  });
});
