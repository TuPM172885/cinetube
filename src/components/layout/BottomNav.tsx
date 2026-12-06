"use client";
// Thumb-friendly tab bar for phones (< md). Hides while scrolling down, returns on scroll up,
// and fades out while the watch page is dimmed (see .bottom-nav in globals.css).
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, type ComponentType, type SVGProps } from "react";
import { BellIcon, CloseIcon, HomeIcon, SearchIcon, SparklesIcon, UserIcon } from "@/components/ui/Icons";
import { fieldClasses } from "@/components/ui/Input";
import { cx } from "@/components/ui/cx";

/** What the tab bar needs to know about the current URL (null while it is not known yet). */
export type NavLocation = { pathname: string; format: string; q: string } | null;

type Tab = {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  active: (loc: NonNullable<NavLocation>) => boolean;
};

const isFollowing = (p: string) => p === "/me/following" || p.startsWith("/me/following/");

export const BOTTOM_TABS: Tab[] = [
  { href: "/", label: "Trang chủ", icon: HomeIcon, active: (l) => l.pathname === "/" && l.format !== "new" },
  { href: "/?format=new#tat-ca", label: "Tập mới", icon: SparklesIcon, active: (l) => l.pathname === "/" && l.format === "new" },
  { href: "/me/following", label: "Theo dõi", icon: BellIcon, active: (l) => isFollowing(l.pathname) },
  {
    href: "/me",
    label: "Của tôi",
    icon: UserIcon,
    active: (l) => (l.pathname === "/me" || l.pathname.startsWith("/me/")) && !isFollowing(l.pathname),
  },
];

/** Scrolled down by more than this many px since the last direction change → hide. */
const HIDE_AFTER_PX = 12;

const tabClass = (active: boolean) =>
  cx(
    "flex h-14 w-full flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium transition-colors",
    active ? "text-accent" : "text-muted hover:text-foreground",
  );

/**
 * Search tab: opens a sheet with the field focused in the same tap, so phones raise the keyboard
 * right away (iOS only does that inside a user gesture). Results land on the home catalog.
 */
function SearchTab({ q }: { q: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          if (input.current) input.current.value = q;
          dialog.current?.showModal();
          input.current?.focus();
        }}
        className={tabClass(false)}
      >
        <SearchIcon width={22} height={22} strokeWidth={1.75} />
        Tìm kiếm
      </button>
      <dialog
        ref={dialog}
        aria-label="Tìm phim"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className={cx(
          "inset-x-0 top-0 bottom-auto m-0 w-full max-w-none border-b border-line bg-surface p-0 text-foreground shadow-pop",
          "backdrop:bg-black/70 open:animate-fade-in",
        )}
      >
        <form
          action="/"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const value = input.current?.value.trim() ?? "";
            close();
            input.current?.blur();
            router.push(value ? `/?q=${encodeURIComponent(value)}#tat-ca` : "/#tat-ca");
          }}
          className="flex items-center gap-2 px-3 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))]"
        >
          <label htmlFor="bottom-search" className="sr-only">
            Tìm phim
          </label>
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" width={18} height={18} />
            <input
              ref={input}
              id="bottom-search"
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Tên phim, nhân vật, kênh…"
              maxLength={100}
              enterKeyHint="search"
              autoComplete="off"
              className={cx(fieldClasses, "rounded-full pl-10")}
            />
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Đóng tìm kiếm"
            className="grid size-11 shrink-0 place-items-center rounded-full text-muted transition hover:bg-white/10 hover:text-foreground"
          >
            <CloseIcon />
          </button>
        </form>
      </dialog>
    </>
  );
}

export function BottomNavView({ location }: { location: NavLocation }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < HIDE_AFTER_PX) return;
      el.toggleAttribute("data-hidden", y > last && y > 80);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const tab = (t: Tab) => {
    const active = location ? t.active(location) : false;
    const Icon = t.icon;
    return (
      <li key={t.href}>
        <Link href={t.href} aria-current={active ? "page" : undefined} className={tabClass(active)}>
          <Icon width={22} height={22} strokeWidth={active ? 2.25 : 1.75} />
          {t.label}
        </Link>
      </li>
    );
  };
  const [home, fresh, following, me] = BOTTOM_TABS;

  return (
    <nav
      ref={ref}
      aria-label="Điều hướng nhanh"
      className={cx(
        "bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-line bg-background/95 md:hidden",
        "pb-[env(safe-area-inset-bottom)] data-[hidden]:translate-y-full",
      )}
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {tab(home)}
        {tab(fresh)}
        <li>
          <SearchTab q={location?.pathname === "/" ? location.q : ""} />
        </li>
        {tab(following)}
        {tab(me)}
      </ul>
    </nav>
  );
}

/** Needs a <Suspense> parent (usePathname / useSearchParams); the fallback is <BottomNavView location={null} />. */
export default function BottomNav() {
  const pathname = usePathname();
  const search = useSearchParams();
  return <BottomNavView location={{ pathname, format: search.get("format") ?? "", q: search.get("q") ?? "" }} />;
}
