import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Logo } from "@/components/ui/Logo";
import { Asterisk, Barcode } from "@/components/ui/shapes";
import { getUnreadCount } from "@/lib/api/notifications";
import { MobileHeaderIcons, MobileTabBar, NavLinks, NavLinksView } from "./NavLinks";
import { UserMenu } from "./UserMenu";
import { getCurrentUser } from "@/lib/api/session";

async function NavWithCount() {
  await connection();
  return <NavLinks unread={await getUnreadCount()} />;
}

async function MobileIconsWithCount() {
  await connection();
  return <MobileHeaderIcons unread={await getUnreadCount()} />;
}

async function TabBarWithUser() {
  await connection();
  const me = await getCurrentUser();
  return <MobileTabBar user={{ name: me.name, image_url: me.image_url }} />;
}

export function Header() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b-[length:var(--stroke)] border-ink bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Link href="/feed" className="group flex items-center gap-2.5" aria-label="goghi, feed">
            <Logo size={32} />
            <span className="nb-ink flex items-center gap-1.5 px-2 py-0.5 font-display text-xl font-bold uppercase leading-tight tracking-wide">
              goghi
              <Asterisk className="size-3 transition-transform duration-300 group-hover:rotate-45 motion-reduce:transition-none" />
            </span>
          </Link>
          <Barcode seed="goghi-header" bars={22} className="hidden h-5 w-20 lg:block" />
          <div className="flex items-center gap-2">
            <Suspense fallback={<NavLinksView pathname={null} />}>
              <NavWithCount />
            </Suspense>
            <Suspense fallback={null}>
              <MobileIconsWithCount />
            </Suspense>
            <div className="hidden sm:block">
              <Suspense fallback={<div className="size-10" aria-hidden />}>
                <UserMenuLoader />
              </Suspense>
            </div>
          </div>
        </div>
        <div className="nb-hazard h-1.5 border-t-2 border-ink" aria-hidden />
      </header>
      <Suspense fallback={null}>
        <TabBarWithUser />
      </Suspense>
    </>
  );
}

async function UserMenuLoader() {
  await connection();
  const me = await getCurrentUser();
  return <UserMenu user={{ id: me.id, name: me.name, image_url: me.image_url }} />;
}
