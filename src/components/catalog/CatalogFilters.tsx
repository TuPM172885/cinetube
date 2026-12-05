import Form from "next/form";
import { SORT_OPTIONS, type NormalizedListParams } from "@/lib/catalog";
import type { CatalogView } from "@/components/catalog/catalog-view";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Select, fieldClasses } from "@/components/ui/Input";
import { cx } from "@/components/ui/cx";
import { SearchIcon } from "@/components/ui/Icons";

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
  view = "grid",
}: {
  action: string;
  params: NormalizedListParams;
  genres: Array<{ slug: string; name: string }>;
  years: number[];
  showGenre?: boolean;
  showSearch?: boolean;
  view?: CatalogView;
}) {
  const hasFilters = Boolean(params.q || (showGenre && params.genre) || params.year || params.sort !== "new");
  return (
    <Form
      // Re-mount when the URL changes so uncontrolled fields show the current filters.
      key={JSON.stringify(params)}
      action={action}
      role="search"
      aria-label="Lọc danh sách phim"
      className="grid gap-3 rounded-2xl border border-line bg-surface/60 p-3 shadow-card backdrop-blur sm:grid-cols-2 sm:p-4 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]"
    >
      {view === "list" ? <input type="hidden" name="view" value="list" /> : null}
      {showSearch ? (
        <div className="relative sm:col-span-2 lg:col-span-1">
          <label htmlFor="filter-q" className="sr-only">
            Tìm kiếm phim
          </label>
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" width={18} height={18} />
          <input
            id="filter-q"
            type="search"
            name="q"
            defaultValue={params.q}
            placeholder="Tên phim, nội dung, kênh…"
            maxLength={100}
            className={cx(fieldClasses, "pl-10")}
          />
        </div>
      ) : null}

      {showGenre ? (
        <div>
          <label htmlFor="filter-genre" className="sr-only">
            Thể loại
          </label>
          <Select id="filter-genre" name="genre" defaultValue={params.genre}>
            <option value="">Tất cả thể loại</option>
            {genres.map((g) => (
              <option key={g.slug} value={g.slug}>
                {g.name}
              </option>
            ))}
          </Select>
        </div>
      ) : null}

      <div>
        <label htmlFor="filter-year" className="sr-only">
          Năm phát hành
        </label>
        <Select id="filter-year" name="year" defaultValue={params.year ? String(params.year) : ""} disabled={years.length === 0}>
          <option value="">{years.length === 0 ? "Chưa có dữ liệu năm" : "Mọi năm"}</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <label htmlFor="filter-sort" className="sr-only">
          Sắp xếp theo
        </label>
        <Select id="filter-sort" name="sort" defaultValue={params.sort}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
        <Button type="submit" className="h-11 flex-1 rounded-xl lg:flex-none">
          Lọc
        </Button>
        {hasFilters ? (
          <ButtonLink href={view === "list" ? `${action}?view=list` : action} variant="outline" className="h-11 rounded-xl">
            Xóa lọc
          </ButtonLink>
        ) : null}
      </div>
    </Form>
  );
}
