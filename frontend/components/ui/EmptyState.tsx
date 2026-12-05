import Image from "next/image";
import type { ReactNode } from "react";
import { Asterisk, Sparkle } from "./Shapes";

/** Illustrations: Open Doodles by Pablo Stanley (CC0), stored in /public/illustrations. */
export type Doodle = "unboxing" | "reading" | "coffee" | "selfie" | "groovy" | "plant" | "levitate" | "meditating";

export function EmptyState({
  doodle,
  title,
  children,
  action,
  compact = false,
}: {
  doodle: Doodle;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? "gap-2 py-4" : "gap-3 py-8"}`}>
      <div className="relative">
        <Sparkle className="absolute -left-4 top-1 size-7" fill="var(--yellow)" />
        <Asterisk className="absolute -right-3 bottom-3 size-5 rotate-12" />
        <Image
          src={`/illustrations/${doodle}.svg`}
          alt=""
          width={1024}
          height={768}
          className={compact ? "h-28 w-auto" : "h-40 w-auto sm:h-48"}
        />
      </div>
      <h2 className="text-lg">{title}</h2>
      {children && <p className="max-w-xs text-sm text-muted">{children}</p>}
      {action}
    </div>
  );
}
