"use client";

import "lenis/dist/lenis.css";
import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import { MotionConfig } from "motion/react";

/**
 * App-wide motion settings:
 * - every Motion animation follows the system "reduce motion" setting;
 * - Lenis smooth scrolling on desktop pointers only (touch keeps native scrolling),
 *   and never when reduced motion is on.
 */
let active: Lenis | null = null;

/** Scroll an element into view, through Lenis when it is driving the page (native scrolling fights it). */
export function scrollToElement(el: HTMLElement, offset = -112) {
  if (active) active.scrollTo(el, { offset });
  else el.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function MotionProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (reduce || coarse) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.12, anchors: { offset: -96 } });
    active = lenis;
    return () => {
      active = null;
      lenis.destroy();
    };
  }, []);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
