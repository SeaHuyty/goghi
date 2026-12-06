"use client"; // Error boundaries must be Client Components

import Link from "next/link";
import { useEffect } from "react";
import { RetryIcon } from "@/components/ui/Icons";
import { Chevrons, CrossCircle, Stripes } from "@/components/ui/shapes";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="mx-auto grid min-h-[80svh] w-full max-w-md place-items-center px-4 py-10">
      <section className="nb-card nb-ink on-ink w-full overflow-hidden" aria-labelledby="error-title">
        <div className="nb-hazard h-4 border-b-[length:var(--stroke)] border-white" aria-hidden />
        <div className="relative p-6">
          <Stripes count={6} className="absolute -right-6 -top-6 size-24 text-white/25" />
          <div className="relative flex items-center gap-4">
            <CrossCircle className="size-14 shrink-0" />
            <div>
              <p className="nb-caption text-grey-300">Error · service unreachable</p>
              <h1 id="error-title" className="text-2xl leading-tight">
                Something broke
              </h1>
            </div>
          </div>
          <p className="relative mt-4 text-sm text-grey-300">
            We couldn’t reach the server. Check that the services are running, then try again.
          </p>
          <Chevrons count={8} className="relative mt-5 h-3 w-28 text-white" />
          <div className="relative mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => retry()} className="nb-btn flex-1 bg-white px-4 py-2.5 text-xs text-ink">
              <RetryIcon className="size-4" /> Try again
            </button>
            <Link href="/feed" className="nb-btn flex-1 bg-ink px-4 py-2.5 text-xs text-white">
              Go to feed
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
