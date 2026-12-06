import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { Asterisk, Barcode } from "@/components/ui/shapes";

/** Landing top bar: logo + wordmark on the left, log in / join on the right. */
export function TopBar() {
  return (
    <header className="sticky top-0 z-30 border-b-[length:var(--stroke)] border-ink bg-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="goghi, home">
          <Logo size={32} />
          <span className="nb-ink flex items-center gap-1.5 px-2 py-0.5 font-display text-xl font-bold uppercase leading-tight tracking-wide">
            goghi
            <Asterisk className="size-3 transition-transform duration-300 group-hover:rotate-45 motion-reduce:transition-none" />
          </span>
        </Link>
        <Barcode seed="goghi-landing" bars={22} className="hidden h-5 w-20 md:block" />
        <nav aria-label="Account" className="flex items-center gap-2">
          <Link href="/login" className="nb-btn px-3 py-1.5 text-xs sm:px-4">
            Log in
          </Link>
          <Link href="/signup" className="nb-btn nb-btn-primary px-3 py-1.5 text-xs sm:px-4">
            Join
          </Link>
        </nav>
      </div>
    </header>
  );
}
