import Link from "next/link";
import type { CatalogView } from "@/components/catalog/catalog-view";
import { cx } from "@/components/ui/cx";

const GridIcon = () => (
  <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
  </svg>
);
const ListIcon = () => (
  <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
  </svg>
);

/** Grid/list switch: plain links, so it works without JS and keeps the other filters. */
export default function ViewToggle({ view, gridHref, listHref }: { view: CatalogView; gridHref: string; listHref: string }) {
  const item = (active: boolean) =>
    cx(
      "inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition sm:h-8",
      active ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground",
    );
  return (
    <div role="group" aria-label="Kiểu hiển thị" className="inline-flex rounded-full border border-line bg-surface/70 p-1">
      <Link href={gridHref} aria-current={view === "grid" ? "true" : undefined} className={item(view === "grid")}>
        <GridIcon />
        Lưới
      </Link>
      <Link href={listHref} aria-current={view === "list" ? "true" : undefined} className={item(view === "list")}>
        <ListIcon />
        Danh sách
      </Link>
    </div>
  );
}
