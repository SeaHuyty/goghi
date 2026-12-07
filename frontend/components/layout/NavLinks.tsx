"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BellIcon, CompassIcon, HomeIcon, PlusIcon, SendIcon } from "@/components/ui/Icons";

// Profile lives in the avatar menu (header, all screen sizes), so it is not repeated here.
const links = [
  { href: "/feed", label: "Feed", Icon: HomeIcon },
  { href: "/explore", label: "Explore", Icon: CompassIcon },
  { href: "/notifications", label: "Alerts", Icon: BellIcon },
  { href: "/messages", label: "Messages", Icon: SendIcon },
];

// Phones: "New post" opens the composer on the feed.
const tabs = [links[0], links[1], { href: "/feed#compose", label: "New post", Icon: PlusIcon }, links[2], links[3]];

// A post page belongs to the feed, so "Feed" stays highlighted there.
const isActive = (pathname: string | null, href: string) =>
  pathname !== null &&
  !href.includes("#") &&
  (href === "/feed" ? pathname === "/feed" || pathname.startsWith("/post/") : pathname.startsWith(href));

/** Unread count on the Alerts link (from notification-service). */
function Badge({ count, href }: { count: number; href: string }) {
  if (href !== "/notifications" || count <= 0) return null;
  return (
    <span className="-my-1 min-w-5 rounded-full border-2 border-current px-1 text-center font-mono text-[10px] leading-4">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> unread</span>
    </span>
  );
}

export function NavLinks({ unread = 0 }: { unread?: number }) {
  return <NavLinksView pathname={usePathname()} unread={unread} />;
}

/** Desktop / tablet navigation inside the header. Hidden on phones (the tab bar takes over). */
export function NavLinksView({ pathname, unread = 0 }: { pathname: string | null; unread?: number }) {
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
            <Badge count={unread} href={href} />
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar for phones: a black strip, the active tab is a white pill. */
export function MobileTabBar({ unread = 0 }: { unread?: number }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="nb-ink on-ink fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 gap-1.5 border-t-[length:var(--stroke)] border-ink px-3 pt-2 sm:hidden"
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
            <span className="relative">
              <Icon className="size-5" />
              {href === "/notifications" && unread > 0 && (
                <span className="absolute -right-1 -top-1 size-2.5 rounded-full border-2 border-ink bg-white">
                  <span className="sr-only">{unread} unread</span>
                </span>
              )}
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
