import { Suspense, type ReactNode } from "react";
import MeTabs from "@/components/user/MeTabs";
import { getCurrentUser } from "@/lib/auth/session";
import { Skeleton } from "@/components/ui/Skeleton";

export default function MeLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<ProfileSkeleton />}>
        <Profile />
      </Suspense>
      <MeTabs />
      <div className="mt-6">{children}</div>
    </div>
  );
}

/** Avatar + name header. Pages below still enforce sign-in with requireUser(). */
async function Profile() {
  const user = await getCurrentUser();
  const name = user?.name || "Tài khoản của tôi";
  const initial = (user?.name.trim()[0] ?? user?.email[0] ?? "?").toUpperCase();
  return (
    <header className="flex items-center gap-4">
      <span
        aria-hidden="true"
        className="grid size-16 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent to-accent-strong text-2xl font-extrabold text-accent-foreground shadow-glow"
      >
        {initial}
      </span>
      <div className="min-w-0">
        <p className="text-caption font-semibold uppercase tracking-[0.2em] text-accent">Tài khoản của tôi</p>
        <h1 className="truncate text-2xl font-extrabold text-foreground">{name}</h1>
        {user ? <p className="truncate text-sm text-muted">{user.email}</p> : null}
      </div>
    </header>
  );
}

function ProfileSkeleton() {
  return (
    <div className="flex items-center gap-4" aria-hidden>
      <Skeleton className="size-16 rounded-full" />
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-7 w-48" />
      </div>
    </div>
  );
}
