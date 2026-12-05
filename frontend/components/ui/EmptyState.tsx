import Image from "next/image";
import type { ReactNode } from "react";
import { Rings, Sparkle, Starburst } from "./shapes";

/** Illustrations: Open Doodles by Pablo Stanley (CC0), stored in /public/illustrations, shown in greyscale. */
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
    <div className={`flex flex-col items-center text-center ${compact ? "gap-2 py-4" : "gap-3 px-4 py-8"}`}>
      <div className="relative">
        <Rings count={4} core={false} className="absolute left-1/2 top-1/2 size-[115%] -translate-x-1/2 -translate-y-1/2 text-grey-200" />
        <Starburst points={4} inner={10} className="absolute -left-5 top-0 size-7" />
        <Sparkle outline className="absolute -right-4 bottom-4 size-6" />
        <Image
          src={`/illustrations/${doodle}.svg`}
          alt=""
          width={1024}
          height={768}
          className={`nb-mono-img relative ${compact ? "h-24 w-auto" : "h-36 w-auto sm:h-44"}`}
        />
      </div>
      <h2 className="text-lg">{title}</h2>
      {children && <p className="max-w-xs text-sm text-muted">{children}</p>}
      {action}
    </div>
  );
}
