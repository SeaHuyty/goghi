import Link from "next/link";
import type { ReactNode } from "react";

const styles = {
  ink: "bg-ink text-white border-ink shadow-[6px_6px_0_0_var(--ink)] hover:shadow-[8px_8px_0_0_var(--ink)]",
  white: "bg-white text-ink border-ink shadow-[6px_6px_0_0_var(--ink)] hover:shadow-[8px_8px_0_0_var(--ink)]",
  // white button with a white shadow, for black surfaces
  onInk: "bg-white text-ink border-white shadow-[6px_6px_0_0_var(--white)] hover:shadow-[8px_8px_0_0_var(--white)]",
} as const;

/**
 * Big square call-to-action link with a hard offset shadow.
 * It lifts on hover and "presses" flat into its shadow while clicked.
 */
export function PressLink({
  href,
  children,
  tone = "ink",
  className = "",
}: {
  href: string;
  children: ReactNode;
  tone?: keyof typeof styles;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center gap-3 border-[length:var(--stroke)] font-mono font-bold uppercase tracking-wider transition-[transform,box-shadow] duration-100 ease-out hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-1.5 active:translate-y-1.5 active:shadow-none motion-reduce:transition-none ${styles[tone]} ${className}`}
    >
      {children}
    </Link>
  );
}
