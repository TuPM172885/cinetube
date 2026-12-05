import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthShell, { AuthFormSkeleton } from "@/components/user/AuthShell";
import { RegisterForm } from "@/components/user/AuthForms";
import { getCurrentUser } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/auth/validation";

export const metadata: Metadata = { title: "Đăng ký", robots: { index: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function RegisterPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AuthShell title="Tạo tài khoản" subtitle="Miễn phí — chỉ cần email và mật khẩu">
      <Suspense fallback={<AuthFormSkeleton />}>
        <RegisterContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function RegisterContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const next = safeNextPath(Array.isArray(sp.next) ? sp.next[0] : sp.next);
  if (await getCurrentUser()) redirect(next);
  return <RegisterForm next={next} />;
}
