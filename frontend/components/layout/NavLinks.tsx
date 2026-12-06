"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, PlusIcon, SendIcon } from "@/components/ui/Icons";

// Profile lives in the avatar menu (header, all screen sizes), so it is not repeated here.
const links = [
  { href: "/feed", label: "Feed", Icon: HomeIcon },
  { href: "/messages", label: "Messages", Icon: SendIcon },
];

// Phones: "New post" sits between the two and opens the composer on the feed.
const tabs = [links[0], { href: "/feed#compose", label: "New post", Icon: PlusIcon }, links[1]];

// A post page belongs to the feed, so "Feed" stays highlighted there.
const isActive = (pathname: string | null, href: string) =>
  pathname !== null &&
  !href.includes("#") &&
  (href === "/feed" ? pathname === "/feed" || pathname.startsWith("/post/") : pathname.startsWith(href));

export function NavLinks() {
  return <NavLinksView pathname={usePathname()} />;
}

/** Desktop / tablet navigation inside the header. Hidden on phones (the tab bar takes over). */
export function NavLinksView({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main" className="hidden items-center gap-2 sm:flex">
      {links.map(({ href, label, Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`nb-btn px-3.5 py-1.5 text-xs ${active ? "nb-btn-ink" : ""}`}
          >
            <Icon className="size-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar for phones: a black strip, the active tab is a white pill. */
export function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="nb-ink on-ink fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 gap-2 border-t-[length:var(--stroke)] border-ink px-3 pt-2 sm:hidden"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      {tabs.map(({ href, label, Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 rounded-full border-2 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wide ${
              active ? "border-white bg-white text-ink" : "border-transparent text-grey-300"
            }`}
          >
            <Icon className="size-5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
