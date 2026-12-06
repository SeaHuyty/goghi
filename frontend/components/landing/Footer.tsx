import Link from "next/link";
import { Asterisk, Barcode } from "@/components/ui/shapes";

/** Small print: credits, links and a barcode. */
export function Footer() {
  return (
    <footer className="border-t-[length:var(--stroke)] border-ink bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="m-0 flex items-center gap-2 font-display text-2xl font-bold uppercase">
            goghi <Asterisk className="size-4" />
          </p>
          <p className="nb-caption m-0 text-grey-600">A CADT DevOps project · 2026</p>
          <p className="nb-caption m-0 text-grey-600">Illustrations: Open Doodles (CC0) · Avatars: DiceBear (CC0)</p>
        </div>
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <nav aria-label="Footer" className="flex gap-4">
            <Link href="/login" className="nb-caption font-bold underline decoration-2 underline-offset-4">
              Log in
            </Link>
            <Link href="/signup" className="nb-caption font-bold underline decoration-2 underline-offset-4">
              Sign up
            </Link>
          </nav>
          <Barcode seed="goghi-footer-2026" bars={34} className="h-8 w-40 text-ink" />
        </div>
      </div>
    </footer>
  );
}
