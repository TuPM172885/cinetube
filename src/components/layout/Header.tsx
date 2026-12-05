import { Suspense } from "react";
import Form from "next/form";
import Link from "next/link";
import { connection } from "next/server";
import UserMenu from "@/components/user/UserMenu";
import GenreMenu from "@/components/layout/GenreMenu";
import NavLinks from "@/components/layout/NavLinks";
import { NavLinksView, navLinkClass } from "@/components/layout/nav-shared";
import MobileNav from "@/components/layout/MobileNav";
import HeaderFrame from "@/components/layout/HeaderFrame";
import BrandMark from "@/components/layout/BrandMark";
import { listGenres } from "@/lib/catalog";
import { fieldClasses } from "@/components/ui/Input";
import { cx } from "@/components/ui/cx";
import { SearchIcon } from "@/components/ui/Icons";

async function headerGenres() {
  await connection();
  const genres = await listGenres({ nonEmptyOnly: true });
  return genres.map(({ slug, name }) => ({ slug, name }));
}

async function DesktopNav() {
  const genres = await headerGenres();
  return (
    <Suspense fallback={<NavLinksView pathname={null} genreMenu={<GenreMenu genres={genres} />} />}>
      <NavLinks genreMenu={<GenreMenu genres={genres} />} />
    </Suspense>
  );
}

async function MobileNavLoader() {
  return <MobileNav genres={await headerGenres()} />;
}

const genresFallbackLink = (
  <Link href="/genres" className={navLinkClass(false)}>
    Thể loại
  </Link>
);

export default function Header() {
  return (
    <HeaderFrame>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <Suspense fallback={<span className="size-10 md:hidden" aria-hidden="true" />}>
          <MobileNavLoader />
        </Suspense>

        <Link href="/" className="flex shrink-0 items-center gap-2 rounded-md" aria-label="CineTube — Trang chủ">
          <BrandMark size={32} />
          <span className="text-lg font-extrabold tracking-tight text-foreground">
            Cine<span className="text-accent">Tube</span>
          </span>
        </Link>

        <nav aria-label="Điều hướng chính" className="ml-2 hidden items-center gap-0.5 md:flex lg:ml-4">
          <Suspense fallback={<NavLinksView pathname={null} genreMenu={genresFallbackLink} />}>
            <DesktopNav />
          </Suspense>
        </nav>

        <Form
          action="/movies"
          role="search"
          aria-label="Tìm phim"
          className="group/search relative ml-auto hidden w-56 transition-[width] duration-300 ease-cinema focus-within:w-80 lg:block"
        >
          <label htmlFor="header-search" className="sr-only">
            Tìm phim
          </label>
          <SearchIcon
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted group-focus-within/search:text-accent"
            width={16}
            height={16}
          />
          <input
            id="header-search"
            type="search"
            name="q"
            placeholder="Tìm phim…"
            maxLength={100}
            enterKeyHint="search"
            className={cx(fieldClasses, "h-10 rounded-full bg-white/5 pl-10 backdrop-blur")}
          />
        </Form>

        {/* Tablet: the full search field doesn't fit next to the nav; link to the catalog search. */}
        <Link
          href="/movies"
          aria-label="Tìm phim"
          className="ml-auto hidden size-10 place-items-center rounded-full text-foreground/85 transition hover:bg-white/10 md:grid lg:hidden"
        >
          <SearchIcon width={18} height={18} />
        </Link>

        <div className="ml-auto flex shrink-0 items-center md:ml-0">
          <Suspense fallback={<span className="block h-9 w-24 animate-pulse rounded-full bg-surface-2" aria-hidden="true" />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </HeaderFrame>
  );
}
