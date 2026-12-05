import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/ui/Logo";
import { Asterisk, Barcode } from "@/components/ui/shapes";
import { MobileTabBar, NavLinks, NavLinksView } from "./NavLinks";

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
          <Suspense fallback={<NavLinksView pathname={null} />}>
            <NavLinks />
          </Suspense>
        </div>
        {/* hazard band under the header (decorative) */}
        <div className="nb-hazard h-1.5 border-t-2 border-ink" aria-hidden />
      </header>
      <Suspense fallback={null}>
        <MobileTabBar />
      </Suspense>
    </>
  );
}
