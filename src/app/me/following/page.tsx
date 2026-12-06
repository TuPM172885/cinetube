import { Suspense } from "react";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { listFollowedSeries } from "@/lib/series/follow";
import { vapidPublicKey } from "@/lib/push";
import SeriesCard from "@/components/series/SeriesCard";
import PushToggle from "@/components/push/PushToggle";
import ListSkeleton from "@/components/user/ListSkeleton";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Bộ đang theo dõi", robots: { index: false } };

export default function FollowingPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <FollowingContent />
    </Suspense>
  );
}

async function FollowingContent() {
  const user = await requireUser("/me/following");
  const series = await listFollowedSeries(user.id, 100);
  const key = vapidPublicKey();
  return (
    <div className="space-y-6">
      {key ? (
        <section aria-labelledby="push-title" className="space-y-3 rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <div>
            <h2 id="push-title" className="text-base font-semibold text-foreground">
              Thông báo tập mới
            </h2>
            <p className="prose-read mt-1 text-sm">
              Nhận thông báo trên thiết bị này khi một bộ bạn theo dõi có tập mới. Mỗi thiết bị cần bật riêng.
            </p>
          </div>
          <PushToggle vapidPublicKey={key} loggedIn />
        </section>
      ) : null}

      <section>
        <p className="mb-4 text-sm text-muted">{series.length} bộ đang theo dõi</p>
        {series.length > 0 ? (
          <ul className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {series.map((s) => (
              <li key={s.id}>
                <SeriesCard series={s} sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
              </li>
            ))}
          </ul>
        ) : (
          <div className="space-y-3 rounded-2xl border border-dashed border-line p-6 text-sm text-muted">
            <p>Bạn chưa theo dõi bộ nào. Bấm “Theo dõi” ở trang một bộ phim AI để nhận tập mới.</p>
            <ButtonLink href="/#tat-ca" variant="outline">
              Khám phá kho phim
            </ButtonLink>
          </div>
        )}
      </section>
    </div>
  );
}
