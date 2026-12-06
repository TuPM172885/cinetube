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

/** Horizontal travel (px) a touch must cover to count as a swipe. */
export const SWIPE_MIN_PX = 40;

/**
 * Slide step for a finished touch gesture: -1 (swiped right → previous), 1 (swiped left → next) or
 * 0 (too short, or mostly vertical, i.e. the user was scrolling the page).
 */
export function swipeStep(dx: number, dy: number): -1 | 0 | 1 {
  if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}
