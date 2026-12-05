// Basic in-memory brute-force friction for login (per email, per process).
// Not shared across instances; good enough for a single-node MVP.

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

type Entry = { count: number; firstAt: number };
const failures = new Map<string, Entry>();

export function isLoginLocked(key: string, now = Date.now()): boolean {
  const e = failures.get(key);
  if (!e) return false;
  if (now - e.firstAt > WINDOW_MS) {
    failures.delete(key);
    return false;
  }
  return e.count >= MAX_FAILURES;
}

export function recordLoginFailure(key: string, now = Date.now()): void {
  const e = failures.get(key);
  if (!e || now - e.firstAt > WINDOW_MS) failures.set(key, { count: 1, firstAt: now });
  else e.count += 1;
  if (failures.size > 10_000) {
    for (const [k, v] of failures) if (now - v.firstAt > WINDOW_MS) failures.delete(k);
  }
}

export function clearLoginFailures(key: string): void {
  failures.delete(key);
}
