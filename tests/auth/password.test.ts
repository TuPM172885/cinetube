import { describe, expect, it } from "vitest";
import { randomBytes, scryptSync } from "node:crypto";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

describe("hashPassword / verifyPassword", () => {
  it("produces scrypt$<salt16>$<hash64> format", () => {
    const h = hashPassword("matkhau123");
    const [alg, salt, hash] = h.split("$");
    expect(alg).toBe("scrypt");
    expect(salt).toMatch(/^[0-9a-f]{32}$/);
    expect(hash).toMatch(/^[0-9a-f]{128}$/);
  });

  it("uses a random salt", () => {
    expect(hashPassword("same")).not.toBe(hashPassword("same"));
  });

  it("verifies the right password and rejects wrong ones", () => {
    const h = hashPassword("Mật khẩu có dấu ✓");
    expect(verifyPassword("Mật khẩu có dấu ✓", h)).toBe(true);
    expect(verifyPassword("Mat khau co dau", h)).toBe(false);
    expect(verifyPassword("", h)).toBe(false);
  });

  it("verifies hashes written by the seed script (same format, default scrypt options)", () => {
    const salt = randomBytes(16);
    const stored = `scrypt$${salt.toString("hex")}$${scryptSync("admin12345", salt, 64).toString("hex")}`;
    expect(verifyPassword("admin12345", stored)).toBe(true);
    expect(verifyPassword("admin123456", stored)).toBe(false);
  });

  it("rejects malformed stored hashes without throwing", () => {
    for (const bad of ["", "plain", "scrypt$zz$yy", "bcrypt$aa$bb", "scrypt$abcd$abcd", "scrypt$$", "scrypt$a$b$c"]) {
      expect(verifyPassword("x", bad)).toBe(false);
    }
  });
});
