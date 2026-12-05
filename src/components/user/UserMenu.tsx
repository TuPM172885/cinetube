// Server component rendered in the site header (no props).
// Reads the session cookie, so the dynamic part streams in behind its own <Suspense>.
import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { ROLE } from "@/lib/constants";
import { ButtonLink } from "@/components/ui/Button";
import UserDropdown from "./UserDropdown";

export default function UserMenu() {
  return (
    <Suspense fallback={<div className="h-9 w-24 animate-pulse rounded-full bg-surface-2" aria-hidden />}>
      <UserMenuContent />
    </Suspense>
  );
}

async function UserMenuContent() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex items-center gap-1 text-sm">
        <Link
          href="/login"
          className="hidden whitespace-nowrap rounded-full px-3 py-1.5 font-medium text-foreground/85 transition hover:text-foreground min-[400px]:inline-block"
        >
          Đăng nhập
        </Link>
        <ButtonLink href="/register" size="sm" className="h-9 px-4 text-sm">
          Đăng ký
        </ButtonLink>
      </div>
    );
  }

  return <UserDropdown name={user.name} email={user.email} isAdmin={user.role === ROLE.ADMIN} />;
}
