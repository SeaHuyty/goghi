"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { RetryIcon } from "@/components/ui/Icons";

/** Re-renders the page on the server, which picks a new random set of photos. */
export function ShuffleButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      onClick={() => startTransition(() => router.refresh())}
      disabled={pending}
      aria-busy={pending}
      className="nb-btn shrink-0 px-3.5 py-1.5 text-xs"
    >
      <RetryIcon className="size-4" />
      {pending ? "Shuffling…" : "Shuffle"}
    </button>
  );
}
