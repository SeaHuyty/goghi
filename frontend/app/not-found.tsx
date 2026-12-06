import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Tag } from "@/components/ui/Label";
import { PerspectiveGrid, Sparkle, Starburst, WireGlobe } from "@/components/ui/shapes";

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main" className="mx-auto grid w-full max-w-lg flex-1 place-items-center px-4 pb-28 pt-10">
        <section className="nb-card w-full overflow-hidden" aria-labelledby="nf-title">
          <div className="nb-ink relative h-48 overflow-hidden border-b-[length:var(--stroke)] border-ink" aria-hidden>
            <PerspectiveGrid className="absolute inset-x-0 bottom-0 h-24 w-full text-white/45" />
            <WireGlobe className="absolute left-1/2 top-4 size-28 -translate-x-1/2 text-white" />
            <Starburst points={4} inner={9} className="absolute left-6 top-6 size-8 text-white" />
            <Sparkle outline className="absolute bottom-8 right-8 size-8 text-white" />
            <p className="absolute bottom-3 left-4 font-display text-6xl font-bold leading-none text-white">404</p>
          </div>
          <div className="p-6">
            <Tag>Err · not found</Tag>
            <h1 id="nf-title" className="mt-3 text-2xl">
              Page not found
            </h1>
            <p className="mt-1 text-sm text-muted">This post or page doesn’t exist, or it was deleted.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/feed" className="nb-btn nb-btn-primary px-5 py-2.5 text-xs">
                Back to the feed
              </Link>
              <Link href="/messages" className="nb-btn px-5 py-2.5 text-xs">
                Messages
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
