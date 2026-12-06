import { Suspense } from "react";
import { TabNav, type TabItem } from "@/components/ui/Tabs";

const LINKS: TabItem[] = [
  { href: "/admin", label: "Tổng quan" },
  { href: "/admin/sources", label: "Nguồn YouTube", matchPrefix: true },
  { href: "/admin/movies", label: "Phim", matchPrefix: true },
  { href: "/admin/series", label: "Phim AI", matchPrefix: false },
  { href: "/admin/series/review", label: "Duyệt tập", matchPrefix: true },
  { href: "/admin/series/tags", label: "Nhãn", matchPrefix: true },
  { href: "/admin/logs", label: "Nhật ký đồng bộ", matchPrefix: true },
];

/** Admin section tabs (TabNav reads the pathname → Suspense under cacheComponents). */
export default function AdminNav() {
  return (
    <Suspense fallback={<div className="mt-5 h-11 rounded-full border border-line" aria-hidden />}>
      <TabNav items={LINKS} label="Quản trị" variant="pill" className="mt-5 w-fit max-w-full" />
    </Suspense>
  );
}
