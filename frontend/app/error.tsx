"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { Window } from "@/components/ui/Window";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto grid min-h-[70svh] w-full max-w-md place-items-center px-4">
      <Window title="system error" tone="pink" className="w-full" bodyClassName="p-6">
        <div className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full border-[length:var(--stroke)] border-ink bg-retro-yellow font-display text-2xl">
            ✕
          </span>
          <div>
            <h1 className="text-xl uppercase">Something broke</h1>
            <p className="mt-1 text-sm text-muted">We couldn’t reach the server. Check that the services are running, then try again.</p>
          </div>
        </div>
        <button type="button" onClick={() => retry()} className="nb-btn nb-btn-pink mt-6 w-full py-2.5 uppercase tracking-wide">
          OK, try again
        </button>
      </Window>
    </main>
  );
}
