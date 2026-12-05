import { Suspense } from "react";
import { TabNav, type TabItem } from "@/components/ui/Tabs";

const TABS: TabItem[] = [
  { href: "/me/watchlist", label: "Danh sách của tôi" },
  { href: "/me/history", label: "Lịch sử xem" },
  { href: "/me/following", label: "Đang theo dõi" },
];

/** Account tabs. TabNav reads the pathname, so it sits behind Suspense (cacheComponents). */
export default function MeTabs() {
  return (
    <Suspense fallback={<div className="mt-6 h-11 border-b border-line" aria-hidden />}>
      <TabNav items={TABS} label="Tài khoản" className="mt-6" />
    </Suspense>
  );
}
