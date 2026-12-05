import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/ui/Logo";
import { MobileTabBar, NavLinks, NavLinksView } from "./NavLinks";

export function Header() {
  return (
    <>
      <header className="sticky top-0 z-30 px-3 pt-3">
        <div className="nb-card mx-auto flex h-16 max-w-5xl items-center justify-between pl-3 pr-2">
          <Link href="/" className="group flex items-center gap-2" aria-label="goghi home">
            <Logo size={34} />
            <span className="nb-sticker -rotate-3 text-lg leading-tight transition-transform group-hover:rotate-0">
              goghi
            </span>
          </Link>
          <Suspense fallback={<NavLinksView pathname={null} />}>
            <NavLinks />
          </Suspense>
        </div>
      </header>
      <Suspense fallback={null}>
        <MobileTabBar />
      </Suspense>
    </>
  );
}
