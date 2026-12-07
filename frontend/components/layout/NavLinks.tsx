"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import type { Author } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { BellIcon, CompassIcon, HomeIcon, PlusIcon, SendIcon } from "@/components/ui/Icons";

// Profile: the avatar menu on larger screens, the avatar tab on phones.
const links = [
  { href: "/feed", label: "Feed", Icon: HomeIcon },
  { href: "/explore", label: "Explore", Icon: CompassIcon },
  { href: "/notifications", label: "Alerts", Icon: BellIcon },
  { href: "/messages", label: "Messages", Icon: SendIcon },
];

// Desktop/tablet header: Messages is the bottom-right bubble there, so it isn't repeated here.
const headerLinks = links.filter((l) => l.href !== "/messages");

// A post page belongs to the feed, so "Feed" stays highlighted there.
const isActive = (pathname: string | null, href: string) =>
  pathname !== null &&
  !href.includes("#") &&
  (href === "/feed"
    ? pathname === "/feed" || pathname.startsWith("/post/")
    : href === "/profile"
      ? pathname === "/profile" // someone else's profile isn't "Me"
      : pathname.startsWith(href));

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
      {headerLinks.map(({ href, label, Icon }) => {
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

/** Phones, top right (Instagram-style): Alerts and Messages as icon buttons. */
export function MobileHeaderIcons({ unread = 0 }: { unread?: number }) {
  const pathname = usePathname();
  const items = [
    { href: "/notifications", label: unread > 0 ? `Alerts, ${unread} unread` : "Alerts", Icon: BellIcon, dot: unread > 0 },
    { href: "/messages", label: "Messages", Icon: SendIcon, dot: false },
  ];
  return (
    <nav aria-label="Inbox" className="flex items-center gap-1 sm:hidden">
      {items.map(({ href, label, Icon, dot }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            className={`relative grid size-10 place-items-center rounded-full ${active ? "nb-ink" : "hover:bg-grey-50"}`}
          >
            <Icon className="size-[22px]" />
            {dot && <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full border-2 border-card bg-ink" aria-hidden />}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Phones: a compact iOS-style floating pill (Instagram-like set): Home, Explore, a + for a new post,
 * and your own avatar for your profile. Alerts and Messages sit in the header instead.
 */
export function MobileTabBar({ user }: { user: Pick<Author, "name" | "image_url"> }) {
  const pathname = usePathname();
  const tab = (href: string, label: string, content: ReactNode) => {
    const active = isActive(pathname, href);
    return (
      <Link
        href={href}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        className={`relative grid h-12 w-16 place-items-center rounded-full ${active ? "text-ink" : "text-grey-300"}`}
      >
        {active && (
          <motion.span
            layoutId="tab-pill"
            className="absolute inset-0 rounded-full bg-white"
            transition={{ type: "spring", stiffness: 500, damping: 38 }}
          />
        )}
        <span className="relative">{content}</span>
      </Link>
    );
  };
  const meActive = isActive(pathname, "/profile");

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 z-30 flex justify-center sm:hidden"
      style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      <div className="nb-ink on-ink flex h-16 items-center gap-3 rounded-full border-[length:var(--stroke)] border-ink px-2 shadow-[0_6px_0_0_rgb(0_0_0/0.18)]">
        {tab("/feed", "Feed", <HomeIcon className="size-6" />)}
        {tab("/explore", "Explore", <CompassIcon className="size-6" />)}
        <Link
          href="/feed#compose"
          aria-label="New post"
          className="group grid size-12 shrink-0 place-items-center rounded-full border-[length:var(--stroke)] border-white bg-white text-ink active:scale-95"
        >
          <PlusIcon className="size-6 transition-transform duration-200 group-active:rotate-90" />
        </Link>
        {tab(
          "/profile",
          "Your profile",
          <span className={`block rounded-full ${meActive ? "ring-2 ring-ink" : "ring-2 ring-white/70"}`}>
            <Avatar author={user} size="sm" />
          </span>,
        )}
      </div>
    </nav>
  );
}
