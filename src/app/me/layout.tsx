import type { ReactNode } from "react";
import MeTabs from "@/components/user/MeTabs";

export default function MeLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-7xl flex-1 bg-neutral-950 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-white">Tài khoản của tôi</h1>
      <MeTabs />
      <div className="mt-6">{children}</div>
    </div>
  );
}
