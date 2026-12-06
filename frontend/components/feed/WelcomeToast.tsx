"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Asterisk } from "@/components/ui/shapes";

/**
 * After signup the app lands on /feed?welcome=1: a black "Welcome to goghi" sticker pops in,
 * stays a few seconds and fades out. The query is dropped so a reload doesn't show it again.
 * Render inside <Suspense> (it reads search params).
 */
export function WelcomeToast() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const welcome = params.get("welcome") === "1";
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!welcome) return;
    const next = new URLSearchParams(params.toString());
    next.delete("welcome");
    const query = next.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false });
    const t = setTimeout(() => setDismissed(true), 3600);
    return () => clearTimeout(t);
    // only once, when the page opens with ?welcome=1
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [shown] = useState(welcome);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-24 z-50 flex justify-center px-4" role="status" aria-live="polite">
      <AnimatePresence>
        {shown && !dismissed && (
          <motion.button
            type="button"
            onClick={() => setDismissed(true)}
            initial={{ opacity: 0, scale: 0.4, rotate: -14 }}
            animate={{ opacity: 1, scale: 1, rotate: -3 }}
            exit={{ opacity: 0, scale: 0.9, y: -12 }}
            transition={{ type: "spring", stiffness: 420, damping: 16 }}
            className="nb-sticker pointer-events-auto flex items-center gap-3 px-5 py-3 text-xl shadow-[6px_6px_0_0_#fff,9px_9px_0_0_#000] sm:text-2xl"
            aria-label="Welcome to goghi. Dismiss"
          >
            Welcome to goghi
            <Asterisk className="nb-spin size-6" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
