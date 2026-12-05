import { Suspense } from "react";
import Form from "next/form";
import Link from "next/link";
import { connection } from "next/server";
import UserMenu from "@/components/user/UserMenu";
import GenreMenu from "@/components/layout/GenreMenu";
import { listGenres } from "@/lib/catalog";
import { FilmIcon, SearchIcon } from "@/components/ui/Icons";

const navLink = "rounded-md px-2 py-1.5 text-sm font-medium text-white/80 transition hover:text-white";

async function HeaderGenres() {
  await connection();
  const genres = await listGenres({ nonEmptyOnly: true });
  return <GenreMenu genres={genres.map(({ slug, name }) => ({ slug, name }))} />;
}

function SearchForm({ id, className = "" }: { id: string; className?: string }) {
  return (
    <Form action="/movies" role="search" aria-label="Tìm phim" className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        Tìm phim
      </label>
      <SearchIcon
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
        width={16}
        height={16}
      />
      <input
        id={id}
        type="search"
        name="q"
        placeholder="Tìm phim…"
        maxLength={100}
        enterKeyHint="search"
        className="h-10 w-full rounded-full border border-white/10 bg-white/5 pl-9 pr-4 text-sm text-white placeholder:text-muted/80 transition hover:border-white/20 focus-visible:border-accent focus-visible:bg-black/40"
      />
    </Form>
  );
}

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2 rounded-md" aria-label="CineTube — Trang chủ">
          <span className="grid size-8 place-items-center rounded-lg bg-accent text-black">
            <FilmIcon width={18} height={18} />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-white">
            Cine<span className="text-accent">Tube</span>
          </span>
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
          <Link href="/" className={navLink}>
            Trang chủ
          </Link>
          <Link href="/movies" className={navLink}>
            Kho phim
          </Link>
          <Suspense
            fallback={
              <Link href="/genres" className={navLink}>
                Thể loại
              </Link>
            }
          >
            <HeaderGenres />
          </Suspense>
          <Link href="/movies?sort=popular" className={navLink}>
            Xem nhiều
          </Link>
        </nav>

        <SearchForm id="header-search" className="ml-auto hidden w-full max-w-xs sm:block" />

        <div className="ml-auto flex shrink-0 items-center sm:ml-0">
          <Suspense fallback={<span className="block h-9 w-24 animate-pulse rounded-full bg-white/5" aria-hidden="true" />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>

      {/* Mobile: compact nav + search on a second row. */}
      <div className="border-t border-white/5 md:hidden">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2 sm:px-6">
          <nav aria-label="Điều hướng chính (di động)" className="scrollbar-none -mx-2 flex gap-1 overflow-x-auto">
            <Link href="/" className={`${navLink} shrink-0`}>
              Trang chủ
            </Link>
            <Link href="/movies" className={`${navLink} shrink-0`}>
              Kho phim
            </Link>
            <Link href="/genres" className={`${navLink} shrink-0`}>
              Thể loại
            </Link>
            <Link href="/movies?sort=popular" className={`${navLink} shrink-0`}>
              Xem nhiều
            </Link>
          </nav>
          <SearchForm id="header-search-mobile" className="sm:hidden" />
        </div>
      </div>
    </header>
  );
}
