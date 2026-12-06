"use client";

import "./audio.css";
import { useEffect, useRef, useState } from "react";

/**
 * "♫ Artist · Track" under a post's author name, like Instagram. Scrolls as a marquee when it
 * doesn't fit (static and truncated with reduced motion).
 */
export function SongLine({
  title,
  artist,
  className = "",
}: {
  title: string;
  artist?: string | null;
  className?: string;
}) {
  const outer = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const [overflow, setOverflow] = useState(false);
  const label = artist ? `${artist} · ${title}` : title;

  useEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const check = () => setOverflow(i.scrollWidth > o.clientWidth + 1);
    const ro = new ResizeObserver(check);
    ro.observe(o);
    check();
    return () => ro.disconnect();
  }, [label]);

  return (
    <span className={`flex min-w-0 items-center gap-1.5 text-xs ${className}`} title={label}>
      <span aria-hidden className="shrink-0 font-bold">
        ♫
      </span>
      <span className="sr-only">Song: {label}</span>
      <span
        ref={outer}
        aria-hidden
        className={`audio-marquee min-w-0 flex-1 overflow-hidden whitespace-nowrap ${overflow ? "is-overflowing" : ""}`}
      >
        <span className="audio-marquee-track">
          <span ref={inner} className="audio-marquee-item">
            {label}
          </span>
          {overflow && <span className="audio-marquee-item audio-marquee-copy">{label}</span>}
        </span>
      </span>
    </span>
  );
}
