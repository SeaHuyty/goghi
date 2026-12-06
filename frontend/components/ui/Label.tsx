import type { ReactNode } from "react";

export function Tag({ children, solid = false, className = "" }: { children: ReactNode; solid?: boolean; className?: string }) {
  return (
    <span className={`nb-tag ${solid ? "border-ink bg-ink text-white" : ""} ${className}`}>{children}</span>
  );
}

export function Pill({ icon, children, className = "" }: { icon: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border-[length:var(--stroke)] border-ink bg-card py-0.5 pl-0.5 pr-3 text-ink ${className}`}
    >
      <span className="nb-ink grid size-6 shrink-0 place-items-center rounded-full" aria-hidden>
        {icon}
      </span>
      <span className="nb-caption font-bold">{children}</span>
    </span>
  );
}
