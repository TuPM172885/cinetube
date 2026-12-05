// Pure: the lines of the "add many sources" textarea.

export const BULK_SOURCES_MAX = 30;

/** One source per line; blank lines and "# comments" are ignored, duplicates removed, at most BULK_SOURCES_MAX kept. */
export function parseSourceLines(raw: string): { lines: string[]; dropped: number } {
  const unique = [
    ...new Set(
      raw
        .split(/\r?\n/)
        .map((l) => l.replace(/\s+#.*$/, "").trim())
        .filter((l) => l.length > 0 && !l.startsWith("#")),
    ),
  ];
  return { lines: unique.slice(0, BULK_SOURCES_MAX), dropped: Math.max(0, unique.length - BULK_SOURCES_MAX) };
}
