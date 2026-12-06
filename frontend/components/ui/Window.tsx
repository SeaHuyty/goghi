import type { ReactNode } from "react";
import { Asterisk, Barcode } from "./shapes";

const tones = {
  ink: "nb-ink on-ink",
  white: "bg-card text-ink",
  grey: "bg-grey-50 text-ink",
} as const;
export type Tone = keyof typeof tones;

/**
 * Panel header strip: an asterisk, a mono label, optional extra content, and a small barcode (decorative).
 * Black by default, so every panel gets a strong top edge like a printed spec sheet.
 */
export function TitleBar({
  title,
  tone = "ink",
  children,
  code,
}: {
  title: ReactNode;
  tone?: Tone;
  children?: ReactNode;
  /** Seed for the decorative barcode; the title is used when it is a string. */
  code?: string;
}) {
  return (
    <div className={`flex h-9 items-center gap-2 border-b-[length:var(--stroke)] border-ink px-3 ${tones[tone]}`}>
      <Asterisk className="size-3.5 shrink-0" />
      <span className="nb-caption min-w-0 flex-1 truncate font-bold">{title}</span>
      {children}
      <Barcode seed={code ?? (typeof title === "string" ? title : "goghi")} bars={16} className="h-4 w-14 shrink-0" />
    </div>
  );
}

/** A bordered panel with a header strip. */
export function Window({
  title,
  tone,
  code,
  children,
  className = "",
  bodyClassName = "p-4 sm:p-5",
  id,
}: {
  title: ReactNode;
  tone?: Tone;
  code?: string;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`nb-card overflow-hidden ${className}`}>
      <TitleBar title={title} tone={tone} code={code} />
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/** Segmented progress pill used while things load. */
export function LoadingBar({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-6" role="status">
      <div className="flex h-10 w-64 max-w-full items-center gap-2 rounded-full border-[length:var(--stroke)] border-ink bg-card p-1 pr-3">
        <span className="nb-ink grid size-7 shrink-0 place-items-center rounded-full">
          <Asterisk className="nb-spin size-4" />
        </span>
        <span className="h-3 flex-1 overflow-hidden">
          <span className="nb-progress block h-full" />
        </span>
      </div>
      <p className="nb-caption font-bold">
        {label}
        <span className="nb-blink" aria-hidden>
          _
        </span>
      </p>
    </div>
  );
}
