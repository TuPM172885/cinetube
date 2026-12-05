// Pure carousel helpers (unit-tested in tests/catalog/carousel.test.ts).

export const HERO_AUTOPLAY_MS = 8000;

/** Index `i` wrapped into [0, n): wrapIndex(-1, 5) → 4, wrapIndex(5, 5) → 0. Returns 0 when n ≤ 0. */
export function wrapIndex(i: number, n: number): number {
  if (n <= 0 || !Number.isFinite(i)) return 0;
  return ((Math.trunc(i) % n) + n) % n;
}

/** Whether autoplay should run right now. */
export function shouldAutoplay(state: {
  count: number;
  paused: boolean;
  reducedMotion: boolean;
  hidden: boolean;
}): boolean {
  return state.count > 1 && !state.paused && !state.reducedMotion && !state.hidden;
}
