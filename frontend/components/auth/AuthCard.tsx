"use client";

import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimate, useReducedMotion } from "motion/react";
import { TitleBar } from "@/components/ui/Window";
import { CrossCircle } from "@/components/ui/shapes";

/**
 * White form card with a title strip. Each new failed result (`result` changes and has an error)
 * shakes the card sideways; reduced motion skips the shake.
 */
export function AuthCard({
  title,
  result,
  children,
  overlay,
}: {
  title: string;
  /** The latest action result; a new object with an error triggers the shake. */
  result: { error?: string } | null;
  children: ReactNode;
  overlay?: ReactNode;
}) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!result?.error || reduce || !scope.current) return;
    animate(scope.current, { x: [0, -16, 14, -10, 8, -4, 0] }, { duration: 0.5, ease: "easeOut" });
  }, [result, reduce, animate, scope]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-md"
    >
      <div ref={scope} className="nb-card relative overflow-hidden">
        <TitleBar title={title} code={`auth-${title}`} />
        <div className="p-5 sm:p-7">{children}</div>
        {overlay}
      </div>
    </motion.div>
  );
}

/** Inline error under the form, announced right away. */
export function FormError({ id, message }: { id: string; message?: string }) {
  return (
    <div id={id} role="alert" aria-atomic="true">
      <AnimatePresence initial={false}>
        {message && (
          <motion.p
            key={message}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="m-0 overflow-hidden"
          >
            <span className="nb-ink mt-1 flex items-start gap-2 px-3 py-2 text-sm font-medium">
              <CrossCircle className="mt-0.5 size-4 shrink-0" />
              {message}
            </span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
