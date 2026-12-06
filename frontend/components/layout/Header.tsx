import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { LogoutIcon } from "@/components/ui/Icons";
import { Logo } from "@/components/ui/Logo";
import { Asterisk, Barcode } from "@/components/ui/shapes";
import { logout } from "@/lib/api/auth-actions";
import { getUnreadCount } from "@/lib/api/notifications";
import { MobileTabBar, NavLinks, NavLinksView } from "./NavLinks";

async function NavWithCount() {
  await connection();
  return <NavLinks unread={await getUnreadCount()} />;
}

async function TabBarWithCount() {
  await connection();
  return <MobileTabBar unread={await getUnreadCount()} />;
}

function SignOutButton() {
  return (
    <form action={logout}>
      <button type="submit" className="nb-btn px-2.5 py-1.5 text-xs" aria-label="Sign out" title="Sign out">
        <LogoutIcon className="size-4" />
      </button>
    </form>
  );
}

export function Header() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b-[length:var(--stroke)] border-ink bg-card">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
          <Link href="/" className="group flex items-center gap-2.5" aria-label="goghi, home">
            <Logo size={32} />
            <span className="nb-ink flex items-center gap-1.5 px-2 py-0.5 font-display text-xl font-bold uppercase leading-tight tracking-wide">
              goghi
              <Asterisk className="size-3 transition-transform duration-300 group-hover:rotate-45 motion-reduce:transition-none" />
            </span>
            <span className="nb-caption hidden text-muted md:inline">social / v1</span>
          </Link>
          <Barcode seed="goghi-header" bars={22} className="hidden h-5 w-20 lg:block" />
          <div className="flex items-center gap-2">
            <Suspense fallback={<NavLinksView pathname={null} />}>
              <NavWithCount />
            </Suspense>
            <SignOutButton />
          </div>
        </div>
        <div className="nb-hazard h-1.5 border-t-2 border-ink" aria-hidden />
      </header>
      <Suspense fallback={null}>
        <TabBarWithCount />
      </Suspense>
    </>
  );
}
