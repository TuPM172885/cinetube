"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { NavLinksView } from "./nav-shared";

/** Main navigation with the current section highlighted. Needs a <Suspense> parent (usePathname). */
export default function NavLinks({ genreMenu }: { genreMenu: ReactNode }) {
  const pathname = usePathname();
  return <NavLinksView pathname={pathname} genreMenu={genreMenu} />;
}
