import type { ReactNode } from "react";
import { DotGrid, Starburst } from "./shapes";

/**
 * Visible page title: index number + squared display heading + mono caption,
 * so each page says where you are. Decorations are aria-hidden.
 */
export function PageHeading({
  index,
  title,
  caption,
  action,
}: {
  index: string;
  title: string;
  caption?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="relative mb-5 flex items-end gap-3 border-b-[length:var(--stroke)] border-ink pb-3">
      <div className="min-w-0 flex-1">
        <p className="nb-caption flex items-center gap-2 font-bold text-muted">
          <span className="nb-ink px-1.5 py-px">{index}</span>
          {caption}
        </p>
        <h1 className="mt-1 flex items-center gap-2 text-3xl leading-none sm:text-4xl">
          {title}
          <Starburst points={4} inner={9} className="size-5 shrink-0 sm:size-6" />
        </h1>
      </div>
      <DotGrid cols={6} rows={3} fade className="hidden h-6 w-12 shrink-0 sm:block" />
      {action}
    </div>
  );
}
