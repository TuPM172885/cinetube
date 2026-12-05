import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { isYoutubeConfigured } from "@/lib/sync";
import AdminNav from "@/components/admin/AdminNav";
import DemoBanner from "@/components/admin/DemoBanner";
import { AdminSkeleton } from "@/components/admin/ui";
import { Badge } from "@/components/ui/Badge";

export const metadata: Metadata = { title: { default: "Quản trị", template: "%s · Quản trị CineTube" }, robots: { index: false } };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<AdminSkeleton />}>
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </div>
  );
}

/** Nothing admin-related renders unless the viewer is an admin (others get notFound()). */
async function AdminGate({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-caption font-semibold uppercase tracking-[0.2em] text-accent">Bảng điều khiển</p>
          <h1 className="text-title font-extrabold text-foreground">Quản trị CineTube</h1>
        </div>
        {isYoutubeConfigured() ? <Badge tone="success">YouTube API đã kết nối</Badge> : <Badge tone="warning">Chế độ demo</Badge>}
      </div>
      <AdminNav />
      {!isYoutubeConfigured() && <DemoBanner />}
      <div className="mt-6">{children}</div>
    </>
  );
}
