// URL slugs from (Vietnamese) titles. Pure functions: safe to import anywhere, including scripts and tests.

/** "Phim Hoạt Hình: Đất Rừng!" -> "phim-hoat-hinh-dat-rung". Empty input -> "". */
export function slugify(input: string, maxLength = 80): string {
  const slug = input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // combining diacritics (Vietnamese tones, accents)
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/&/g, " va ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length <= maxLength) return slug;
  // Cut on a word boundary when possible.
  const cut = slug.slice(0, maxLength);
  const lastDash = cut.lastIndexOf("-");
  return (lastDash > maxLength / 2 ? cut.slice(0, lastDash) : cut).replace(/-+$/g, "");
}

/**
 * Returns `slugify(title)` or, when taken, the first free "<slug>-2", "<slug>-3"...
 * Falls back to `fallback` (e.g. the YouTube id) when the title has no usable characters.
 */
export async function uniqueSlug(
  title: string,
  isTaken: (slug: string) => Promise<boolean>,
  fallback = "phim",
): Promise<string> {
  const base = slugify(title) || slugify(fallback) || "phim";
  if (!(await isTaken(base))) return base;
  for (let i = 2; i < 1000; i++) {
    const candidate = `${base}-${i}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}
