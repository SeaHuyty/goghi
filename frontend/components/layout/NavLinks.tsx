"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, SendIcon, UserIcon } from "@/components/ui/Icons";

const links = [
  { href: "/", label: "Home", Icon: HomeIcon, color: "bg-retro-yellow" },
  { href: "/messages", label: "Messages", Icon: SendIcon, color: "bg-retro-cyan" },
  { href: "/profile", label: "Profile", Icon: UserIcon, color: "bg-retro-pink" },
];

const isActive = (pathname: string | null, href: string) =>
  pathname !== null && (href === "/" ? pathname === "/" : pathname.startsWith(href));

export function NavLinks() {
  return <NavLinksView pathname={usePathname()} />;
}

/** Desktop / tablet navigation inside the header. Hidden on phones (the tab bar takes over). */
export function NavLinksView({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main" className="hidden items-center gap-2 sm:flex">
      {links.map(({ href, label, Icon, color }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`nb-btn px-3.5 py-1.5 text-sm ${active ? color : "bg-card"}`}
          >
            <Icon className="size-[18px]" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar for phones. */
export function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-3 gap-2 rounded-[var(--radius)] border-[length:var(--stroke)] border-ink bg-card p-2 shadow-brut sm:hidden"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      {links.map(({ href, label, Icon, color }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 rounded-lg border-[length:var(--stroke)] py-1.5 text-[11px] font-bold transition-colors ${
              active ? `${color} border-ink` : "border-transparent text-muted"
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
