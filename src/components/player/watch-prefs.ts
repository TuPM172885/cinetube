// Per-device viewing preferences (localStorage) as a tiny external store for useSyncExternalStore.
// Server render and first hydration use the defaults, so markup never mismatches.

export type WatchPrefs = {
  /** Dim the page around the player while a video plays. */
  autoDim: boolean;
  /** Theater mode (wide frame, darkened page). */
  theater: boolean;
  /** Jump to the next episode when one ends. */
  autoNext: boolean;
};

export const DEFAULT_PREFS: WatchPrefs = { autoDim: true, theater: false, autoNext: true };

/** Wait this long after playback starts (or the last interaction) before dimming. */
export const DIM_AFTER_MS = 5_000;

const KEY = "cinetube:watch-prefs";
const EVENT = "cinetube:watch-prefs";

export function parsePrefs(raw: string | null): WatchPrefs {
  if (!raw) return DEFAULT_PREFS;
  try {
    const v = JSON.parse(raw) as Partial<Record<keyof WatchPrefs, unknown>>;
    const pick = (k: keyof WatchPrefs) => (typeof v[k] === "boolean" ? (v[k] as boolean) : DEFAULT_PREFS[k]);
    return { autoDim: pick("autoDim"), theater: pick("theater"), autoNext: pick("autoNext") };
  } catch {
    return DEFAULT_PREFS;
  }
}

let cachedRaw: string | null | undefined;
let cached: WatchPrefs = DEFAULT_PREFS;

export function getPrefs(): WatchPrefs {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    /* storage blocked (private mode): use defaults */
  }
  // Same snapshot object while storage is unchanged, as useSyncExternalStore requires.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parsePrefs(raw);
  }
  return cached;
}

export function getServerPrefs(): WatchPrefs {
  return DEFAULT_PREFS;
}

export function setPref<K extends keyof WatchPrefs>(key: K, value: WatchPrefs[K]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...getPrefs(), [key]: value }));
  } catch {
    /* ignore: the choice just won't persist */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribePrefs(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
