import type { ReactNode } from "react";

const tones = {
  yellow: "bg-retro-yellow",
  pink: "bg-retro-pink",
  cyan: "bg-retro-cyan",
  mint: "bg-retro-mint",
  lilac: "bg-retro-lilac",
  paper: "bg-paper-deep",
} as const;
export type Tone = keyof typeof tones;

/** Old-desktop title bar: a label on the left, three window buttons on the right (decorative). */
export function TitleBar({ title, tone = "yellow", children }: { title: ReactNode; tone?: Tone; children?: ReactNode }) {
  return (
    <div className={`flex h-9 items-center gap-2 border-b-[length:var(--stroke)] border-ink px-3 ${tones[tone]}`}>
      <span className="min-w-0 flex-1 truncate font-mono text-xs font-bold uppercase tracking-wider">{title}</span>
      {children}
      <span className="flex shrink-0 gap-1" aria-hidden>
        {["M3 9h6", "M3 3h6v6H3z", "M3 3l6 6M9 3l-6 6"].map((d) => (
          <svg key={d} viewBox="0 0 12 12" className="size-4 border-2 border-ink bg-card" fill="none" stroke="#111" strokeWidth="1.6">
            <path d={d} />
          </svg>
        ))}
      </span>
    </div>
  );
}

/** A card that looks like a retro desktop window. */
export function Window({
  title,
  tone,
  children,
  className = "",
  bodyClassName = "p-4 sm:p-5",
}: {
  title: ReactNode;
  tone?: Tone;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`nb-card overflow-hidden ${className}`}>
      <TitleBar title={title} tone={tone} />
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/** Retro progress bar used while things load. */
export function LoadingBar({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-6" role="status" aria-label={label}>
      <div className="h-6 w-56 max-w-full overflow-hidden rounded-full border-[length:var(--stroke)] border-ink bg-card p-0.5">
        <div className="nb-progress h-full rounded-full" />
      </div>
      <p className="font-display text-sm uppercase tracking-widest">
        {label} <span className="font-mono text-xs font-normal normal-case tracking-normal text-muted">| please wait…</span>
      </p>
    </div>
  );
}
