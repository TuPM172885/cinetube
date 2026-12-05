import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// Stored format: scrypt$<saltHex>$<hashHex>
// salt = 16 random bytes, hash = scryptSync(password, salt, 64) with default options.
const KEY_LENGTH = 64;
const SALT_BYTES = 16;

export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_BYTES);
  const hash = scryptSync(password, salt, KEY_LENGTH);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, saltHex, hashHex] = parts;
  if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(hashHex)) return false;
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  if (salt.length === 0 || expected.length !== KEY_LENGTH) return false;
  const actual = scryptSync(password, salt, KEY_LENGTH);
  return timingSafeEqual(actual, expected);
}

/** A valid hash of a random password: used to spend the same time when the email doesn't exist. */
let dummyHash: string | null = null;
export function getDummyHash(): string {
  dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
  return dummyHash;
}
