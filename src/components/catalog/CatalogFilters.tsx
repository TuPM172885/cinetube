import Form from "next/form";
import Link from "next/link";
import { SORT_OPTIONS, type NormalizedListParams } from "@/lib/catalog";
import { SearchIcon } from "@/components/ui/Icons";

const fieldClass =
  "h-11 w-full rounded-lg border border-white/10 bg-surface px-3 text-sm text-white placeholder:text-muted/70 hover:border-white/20 focus-visible:border-accent";

/**
 * GET form driving the catalog query string. Works without JavaScript. Selects do not
 * auto-submit (keyboard users would trigger a navigation per arrow key): the visible
 * "Lọc" button submits. Changing a filter resets to page 1 (no `page` field).
 */
export default function CatalogFilters({
  action,
  params,
  genres,
  years,
  showGenre = true,
  showSearch = true,
}: {
  action: string;
  params: NormalizedListParams;
  genres: Array<{ slug: string; name: string }>;
  years: number[];
  showGenre?: boolean;
  showSearch?: boolean;
}) {
  const hasFilters = Boolean(params.q || (showGenre && params.genre) || params.year || params.sort !== "new");
  return (
    <Form
      // Re-mount when the URL changes so uncontrolled fields show the current filters.
      key={JSON.stringify(params)}
      action={action}
      role="search"
      aria-label="Lọc danh sách phim"
      className="grid gap-3 rounded-2xl border border-white/10 bg-surface/50 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]"
    >
      {showSearch ? (
        <div className="relative sm:col-span-2 lg:col-span-1">
          <label htmlFor="filter-q" className="sr-only">
            Tìm kiếm phim
          </label>
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" width={18} height={18} />
          <input
            id="filter-q"
            type="search"
            name="q"
            defaultValue={params.q}
            placeholder="Tên phim, nội dung, kênh…"
            maxLength={100}
            className={`${fieldClass} pl-10`}
          />
        </div>
      ) : null}

      {showGenre ? (
        <div>
          <label htmlFor="filter-genre" className="sr-only">
            Thể loại
          </label>
          <select id="filter-genre" name="genre" defaultValue={params.genre} className={fieldClass}>
            <option value="">Tất cả thể loại</option>
            {genres.map((g) => (
              <option key={g.slug} value={g.slug}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div>
        <label htmlFor="filter-year" className="sr-only">
          Năm phát hành
        </label>
        <select
          id="filter-year"
          name="year"
          defaultValue={params.year ? String(params.year) : ""}
          className={fieldClass}
          disabled={years.length === 0}
        >
          <option value="">{years.length === 0 ? "Chưa có dữ liệu năm" : "Mọi năm"}</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-sort" className="sr-only">
          Sắp xếp theo
        </label>
        <select id="filter-sort" name="sort" defaultValue={params.sort} className={fieldClass}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
        <button
          type="submit"
          className="h-11 flex-1 rounded-lg bg-accent px-5 text-sm font-bold text-black transition hover:bg-accent-strong lg:flex-none"
        >
          Lọc
        </button>
        {hasFilters ? (
          <Link
            href={action}
            className="inline-flex h-11 items-center rounded-lg border border-white/15 px-4 text-sm font-medium text-white/80 hover:bg-white/5"
          >
            Xóa lọc
          </Link>
        ) : null}
      </div>
    </Form>
  );
}
