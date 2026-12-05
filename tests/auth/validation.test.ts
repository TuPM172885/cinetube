import { describe, expect, it } from "vitest";
import {
  isFinished,
  loginSchema,
  normalizeProgress,
  parseProgress,
  progressPercent,
  registerSchema,
  resumePosition,
  safeNextPath,
} from "@/lib/auth/validation";
import { clearLoginFailures, isLoginLocked, recordLoginFailure } from "@/lib/auth/rate-limit";

describe("parseProgress", () => {
  it("accepts a JSON body (application/json or sendBeacon text/plain)", () => {
    const r = parseProgress(JSON.stringify({ movieId: "m1", positionSec: 12.5, durationSec: 5400 }));
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toEqual({ movieId: "m1", positionSec: 12.5, durationSec: 5400 });
  });

  it("rejects malformed bodies", () => {
    expect(parseProgress("").success).toBe(false);
    expect(parseProgress("not json").success).toBe(false);
    expect(parseProgress("null").success).toBe(false);
    expect(parseProgress(JSON.stringify({ movieId: "", positionSec: 1, durationSec: 2 })).success).toBe(false);
    expect(parseProgress(JSON.stringify({ movieId: "m", positionSec: -1, durationSec: 2 })).success).toBe(false);
    expect(parseProgress(JSON.stringify({ movieId: "m", positionSec: "10", durationSec: 2 })).success).toBe(false);
    expect(parseProgress(JSON.stringify({ movieId: "m", positionSec: 1 })).success).toBe(false);
    expect(parseProgress('{"movieId":"m","positionSec":1e999,"durationSec":2}').success).toBe(false);
  });
});

describe("normalizeProgress", () => {
  it("clamps the position into [0, duration] and rounds", () => {
    expect(normalizeProgress(99999, 600, 500)).toEqual({ positionSec: 600, durationSec: 600 });
    expect(normalizeProgress(12.6, 600.4, 500)).toEqual({ positionSec: 13, durationSec: 600 });
    expect(normalizeProgress(0, 600, 500)).toEqual({ positionSec: 0, durationSec: 600 });
  });

  it("falls back to the stored movie duration when the player reports 0", () => {
    expect(normalizeProgress(100, 0, 500)).toEqual({ positionSec: 100, durationSec: 500 });
    expect(normalizeProgress(900, 0, 500)).toEqual({ positionSec: 500, durationSec: 500 });
  });
});

describe("finished / resume", () => {
  it("treats >= 95% as finished and resumes from 0", () => {
    expect(isFinished(95, 100)).toBe(true);
    expect(isFinished(94, 100)).toBe(false);
    expect(resumePosition(96, 100)).toBe(0);
    expect(resumePosition(100, 100)).toBe(0);
    expect(resumePosition(40, 100)).toBe(40);
    expect(resumePosition(0, 100)).toBe(0);
  });

  it("computes a bounded percentage", () => {
    expect(progressPercent(50, 200)).toBe(25);
    expect(progressPercent(10, 0)).toBe(0);
    expect(progressPercent(300, 200)).toBe(100);
  });
});

describe("safeNextPath (no open redirect)", () => {
  it("keeps same-site relative paths", () => {
    expect(safeNextPath("/movies/abc?t=1#x")).toBe("/movies/abc?t=1#x");
    expect(safeNextPath("/me/watchlist")).toBe("/me/watchlist");
  });

  it("rejects external or tricky targets", () => {
    for (const bad of [
      "https://evil.com",
      "//evil.com",
      "/\\evil.com",
      "\\\\evil.com",
      "javascript:alert(1)",
      "evil.com",
      "/\t/evil.com",
      "/\n/evil.com",
      "",
      undefined,
      null,
      ["/x"],
    ]) {
      expect(safeNextPath(bad)).toBe("/");
    }
  });

  it("re-validates after URL normalization (dot segments, encoded slashes/backslashes)", () => {
    for (const bad of [
      "/.//evil.com",
      "/..//evil.com",
      "/%2e//evil.com",
      "/%2E%2E//evil.com",
      "/a/..//evil.com",
      "/\\evil.com",
      "/%5Cevil.com",
      "/%5cevil.com",
      "/%2F%2Fevil.com",
      "/%2f/evil.com",
      "/%",
      "https://evil.com",
      "//evil.com",
      "///evil.com",
    ]) {
      expect(safeNextPath(bad), bad).toBe("/");
    }
  });

  it("honours a custom fallback", () => {
    expect(safeNextPath("/.//evil.com", "")).toBe("");
    expect(safeNextPath("/movies/x", "")).toBe("/movies/x");
  });

  it("keeps valid paths intact after normalization", () => {
    expect(safeNextPath("/movies/sintel?x=1#t")).toBe("/movies/sintel?x=1#t");
    expect(safeNextPath("/movies/./sintel")).toBe("/movies/sintel");
    expect(safeNextPath("/search?q=a//b")).toBe("/search?q=a//b");
    expect(safeNextPath("/movies/phim-vi%E1%BB%87t")).toBe("/movies/phim-vi%E1%BB%87t");
  });

  it("avoids loops back to the auth pages", () => {
    expect(safeNextPath("/login?next=/x")).toBe("/");
    expect(safeNextPath("/register")).toBe("/");
  });
});

describe("auth schemas", () => {
  it("normalizes email", () => {
    const r = loginSchema.safeParse({ email: "  Admin@CineTube.Local ", password: "x" });
    expect(r.success && r.data.email).toBe("admin@cinetube.local");
  });

  it("validates registration with Vietnamese messages", () => {
    const r = registerSchema.safeParse({ name: "A", email: "bad", password: "short", confirm: "nope" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const msgs = r.error.issues.map((i) => i.message).join(" | ");
      expect(msgs).toContain("Tên phải có ít nhất 2 ký tự");
      expect(msgs).toContain("Email không hợp lệ");
      expect(msgs).toContain("Mật khẩu phải có ít nhất 8 ký tự");
    }
    const mismatch = registerSchema.safeParse({ name: "An", email: "a@b.vn", password: "12345678", confirm: "123456789" });
    expect(mismatch.success).toBe(false);
    const ok = registerSchema.safeParse({ name: "An", email: "a@b.vn", password: "12345678", confirm: "12345678" });
    expect(ok.success).toBe(true);
  });
});

describe("login rate limit", () => {
  it("locks after 5 failures within the window and unlocks after it", () => {
    const key = "rl@test.local";
    clearLoginFailures(key);
    const t0 = 1_000_000;
    for (let i = 0; i < 4; i++) recordLoginFailure(key, t0);
    expect(isLoginLocked(key, t0)).toBe(false);
    recordLoginFailure(key, t0);
    expect(isLoginLocked(key, t0 + 1000)).toBe(true);
    expect(isLoginLocked(key, t0 + 16 * 60 * 1000)).toBe(false);
  });
});
