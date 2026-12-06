import type { CSSProperties } from "react";
import { Asterisk } from "@/components/ui/shapes";

export type TickerItem = { icon: "★" | "♫" | "⟳"; text: string };

/** Shown while the real posts load, and whenever the post-service can't be reached. */
export const FALLBACK_TICKER: TickerItem[] = [
  { icon: "★", text: "Post a photo" },
  { icon: "⟳", text: "Repost the good stuff" },
  { icon: "♫", text: "Share the song stuck in your head" },
  { icon: "★", text: "Comment, reply, follow" },
  { icon: "⟳", text: "DM your friends" },
  { icon: "♫", text: "Black & white only" },
];

/**
 * Two crossing tapes (black and white) that scroll forever in opposite directions.
 * Screen readers get the list once; the moving copies are hidden from them.
 * Hover pauses; reduced motion stops the scroll.
 */
export function TickerTape({ items }: { items: TickerItem[] }) {
  const list = items.length ? items : FALLBACK_TICKER;
  // Repeat short lists so one copy is always wider than the screen.
  const filled = Array.from({ length: Math.max(1, Math.ceil(8 / list.length)) }, () => list).flat();
  const speed = { "--lp-speed": `${Math.max(28, filled.length * 5)}s` } as CSSProperties;

  return (
    <section aria-label="Happening on goghi" className="relative overflow-hidden py-8 sm:py-12">
      <ul className="sr-only">
        {list.map((it, i) => (
          <li key={i}>{it.text}</li>
        ))}
      </ul>
      <div aria-hidden className="flex flex-col">
        <Tape items={filled} tone="ink" style={speed} className="-rotate-1" />
        <Tape items={filled} tone="white" style={speed} reverse className="mt-3 rotate-1" />
      </div>
    </section>
  );
}

function Tape({
  items,
  tone,
  reverse = false,
  style,
  className = "",
}: {
  items: TickerItem[];
  tone: "ink" | "white";
  reverse?: boolean;
  style: CSSProperties;
  className?: string;
}) {
  const colours = tone === "ink" ? "nb-ink border-ink" : "bg-white text-ink border-ink";
  return (
    <div className={`lp-tape relative -mx-8 overflow-hidden border-y-[length:var(--stroke)] ${colours} ${className}`}>
      <div className={`lp-marquee flex w-max ${reverse ? "lp-marquee-reverse" : ""}`} style={style}>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center">
            {items.map((it, i) => (
              <span key={i} className="flex items-center gap-3 whitespace-nowrap px-5 py-3 font-display text-lg font-bold uppercase tracking-wide sm:text-2xl">
                <span className="font-mono text-base sm:text-xl">{it.icon}</span>
                {it.text}
                <Asterisk className="ml-5 size-3.5 shrink-0" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
