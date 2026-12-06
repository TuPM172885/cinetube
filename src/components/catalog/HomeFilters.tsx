import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  BROWSE_SORTS,
  browseHref,
  FORMAT_OPTIONS,
  hasActiveFilters,
  LENGTH_OPTIONS,
  toggleTag,
  type BrowseParams,
  type BrowseResult,
} from "@/lib/series/browse";
import { TROPE_TAGS, WORLD_TAGS, type TagDef } from "@/lib/series/tags";
import { TAG_GROUP } from "@/lib/constants";
import { chipClasses } from "@/components/ui/Badge";
import { fieldClasses } from "@/components/ui/Input";
import { cx } from "@/components/ui/cx";
import { SearchIcon } from "@/components/ui/Icons";
import FilterSheet from "./FilterSheet";

/** Anchor of the catalog grid: filter links jump back to it instead of the top of the page. */
export const CATALOG_ANCHOR = "#tat-ca";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
      <span className="shrink-0 text-caption font-semibold uppercase tracking-wider text-subtle md:w-20">{label}</span>
      <ul className="flex min-w-0 flex-1 flex-wrap gap-2">{children}</ul>
    </div>
  );
}

function Chip({ href, active, count, dot, children }: { href: string; active: boolean; count?: number; dot?: string; children: ReactNode }) {
  const empty = count === 0 && !active;
  return (
    <li className="shrink-0">
      {empty ? (
        <span aria-disabled="true" className={chipClasses(false, "cursor-default opacity-40 hover:border-line hover:text-foreground/85")}>
          {children}
          <span className="opacity-60">0</span>
        </span>
      ) : (
        <Link href={href} scroll={false} aria-current={active ? "true" : undefined} className={chipClasses(active)}>
          {dot ? <span aria-hidden="true" className={cx("size-1.5 rounded-full", active ? "bg-current" : dot)} /> : null}
          {children}
          {count !== undefined ? <span className="opacity-60">{count}</span> : null}
        </Link>
      )}
    </li>
  );
}

/** How many filter choices differ from the defaults (badge on the phone "Bộ lọc" button). */
export function activeFilterCount(params: BrowseParams): number {
  return params.tags.length + (params.format ? 1 : 0) + (params.len ? 1 : 0) + (params.sort !== "new" ? 1 : 0);
}

/**
 * Server-rendered filter bar of the home catalog: every choice is a plain link (works without JS,
 * shareable URL). Label chips toggle; each shows how many series the grid would have with it.
 * Tablet/desktop show the filters inline; phones get the search field plus a "Bộ lọc" bottom sheet.
 */
export default function HomeFilters({ params, result }: { params: BrowseParams; result: BrowseResult }) {
  const href = (o: Partial<BrowseParams>) => browseHref(params, { page: 1, ...o }, CATALOG_ANCHOR);
  const tagChip = (t: TagDef) => (
    <Chip
      key={t.slug}
      href={href({ tags: toggleTag(params.tags, t.slug) })}
      active={params.tags.includes(t.slug)}
      count={result.tagCounts[t.slug]}
      dot={t.group === TAG_GROUP.WORLD ? "bg-violet-300" : "bg-teal-300"}
    >
      {t.name}
    </Chip>
  );

  const sortNav = (
    <nav aria-label="Sắp xếp" className="scrollbar-none -mr-4 overflow-x-auto pr-4 md:mr-0 md:pr-0">
      <ul className="flex w-max gap-1 rounded-full border border-line bg-white/5 p-1">
        {BROWSE_SORTS.map((s) => (
          <li key={s.value} className="shrink-0">
            <Link
              href={href({ sort: s.value })}
              scroll={false}
              aria-current={params.sort === s.value ? "true" : undefined}
              className={cx(
                "inline-flex h-10 items-center rounded-full px-3.5 text-sm font-medium transition md:h-8 md:px-3 md:text-xs",
                params.sort === s.value ? "bg-accent text-accent-foreground" : "text-foreground/75 hover:text-foreground",
              )}
            >
              {s.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );

  const rows = (
    <>
      <Row label="Định dạng">
        {FORMAT_OPTIONS.map((f) => (
          <Chip key={f.value || "all"} href={href({ format: f.value })} active={params.format === f.value} count={result.formatCounts[f.value]}>
            {f.label}
          </Chip>
        ))}
      </Row>
      <Row label="Thế giới">{WORLD_TAGS.map(tagChip)}</Row>
      <Row label="Mô-típ">{TROPE_TAGS.map(tagChip)}</Row>
      <Row label="Độ dài">
        {LENGTH_OPTIONS.map((l) => (
          <Chip key={l.value || "all"} href={href({ len: l.value })} active={params.len === l.value}>
            {l.label}
          </Chip>
        ))}
      </Row>
    </>
  );

  const clear = hasActiveFilters(params) ? (
    <Link
      href={browseHref({ ...params, q: "", format: "", tags: [], len: "", page: 1 }, {}, CATALOG_ANCHOR)}
      scroll={false}
      className="inline-flex h-11 items-center text-sm font-medium text-accent hover:underline md:h-auto"
    >
      Xóa bộ lọc
    </Link>
  ) : null;

  return (
    <div className="space-y-3 md:rounded-2xl md:border md:border-line md:bg-surface/60 md:p-4 md:shadow-card md:backdrop-blur">
      <div className="flex gap-2 md:items-center md:gap-3">
        <Form action="/" role="search" aria-label="Tìm trong kho phim" className="relative min-w-0 flex-1">
          {params.format ? <input type="hidden" name="format" value={params.format} /> : null}
          {params.tags.length ? <input type="hidden" name="tag" value={params.tags.join(",")} /> : null}
          {params.len ? <input type="hidden" name="len" value={params.len} /> : null}
          {params.sort !== "new" ? <input type="hidden" name="sort" value={params.sort} /> : null}
          <label htmlFor="filter-q" className="sr-only">
            Tìm phim
          </label>
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" width={18} height={18} />
          <input
            id="filter-q"
            type="search"
            name="q"
            defaultValue={params.q}
            key={params.q}
            placeholder="Tên phim, nhân vật, kênh…"
            maxLength={100}
            enterKeyHint="search"
            className={cx(fieldClasses, "pl-10")}
          />
        </Form>
        <div className="hidden md:block">{sortNav}</div>
        <FilterSheet activeCount={activeFilterCount(params)} total={result.total} clear={clear}>
          {sortNav}
          {rows}
        </FilterSheet>
      </div>

      <div className="hidden space-y-3 md:block">
        {rows}
        {clear ? <div className="flex justify-end border-t border-line pt-3">{clear}</div> : null}
      </div>
    </div>
  );
}
