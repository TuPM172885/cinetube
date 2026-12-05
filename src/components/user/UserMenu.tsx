// Server component rendered in the site header (no props).
// Reads the session cookie, so the dynamic part streams in behind its own <Suspense>.
import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { ROLE } from "@/lib/constants";
import UserDropdown from "./UserDropdown";

export default function UserMenu() {
  return (
    <Suspense fallback={<div className="h-9 w-24 animate-pulse rounded-full bg-neutral-800" aria-hidden />}>
      <UserMenuContent />
    </Suspense>
  );
}

async function UserMenuContent() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex items-center gap-2 text-sm">
        <Link href="/login" className="rounded-full px-3 py-1.5 text-neutral-200 hover:text-white">
          Đăng nhập
        </Link>
        <Link
          href="/register"
          className="rounded-full bg-red-600 px-3 py-1.5 font-medium text-white hover:bg-red-500"
        >
          Đăng ký
        </Link>
      </div>
    );
  }

  return <UserDropdown name={user.name} email={user.email} isAdmin={user.role === ROLE.ADMIN} />;
}
