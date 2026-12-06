"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Asterisk, DotGrid, Sparkle, Starburst } from "@/components/ui/shapes";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { Tag } from "@/components/ui/Label";
import { PressLink } from "./PressLink";
import { SpinGlobe } from "./SpinGlobe";
import Link from "next/link";

const TAGLINE = "post. repost. play.";

// Each letter gets its own look (solid, inverted box, outline) and its own drop-in tilt.
const LETTERS = [
  { ch: "G", look: "solid", tilt: -38 },
  { ch: "O", look: "box", tilt: 26 },
  { ch: "G", look: "solid", tilt: -18 },
  { ch: "H", look: "outline", tilt: 44 },
  { ch: "I", look: "solid", tilt: -30 },
] as const;

const looks = {
  solid: "text-ink",
  box: "nb-ink px-[0.04em] shadow-[0.05em_0.05em_0_0_var(--grey-300)]",
  outline: "text-white [-webkit-text-stroke:max(2px,0.025em)_var(--ink)] [paint-order:stroke_fill]",
} as const;

/** Poster hero: assembling wordmark, typed tagline, parallax shapes and the two calls to action. */
export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });

  const globeY = useTransform(scrollYProgress, [0, 1], [0, 220]);
  const burstY = useTransform(scrollYProgress, [0, 1], [0, -180]);
  const burstR = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const sparkY = useTransform(scrollYProgress, [0, 1], [0, 320]);
  const sparkY2 = useTransform(scrollYProgress, [0, 1], [0, -120]);
  const p = (v: typeof globeY) => (reduce ? 0 : v);

  return (
    <section ref={ref} aria-labelledby="hero-title" className="relative isolate overflow-hidden border-b-[length:var(--stroke)] border-ink">
      {/* ---- decorative layer ---- */}
      <motion.div style={{ y: p(globeY) }} className="pointer-events-none absolute -right-16 bottom-2 -z-10 w-[68vw] text-ink sm:bottom-auto sm:-right-12 sm:top-[40%] sm:w-[min(46vw,460px)]">
        <SpinGlobe className="w-full" />
      </motion.div>
      <motion.div
        style={{ y: p(burstY), rotate: p(burstR) }}
        className="pointer-events-none absolute -left-10 bottom-10 -z-10 w-28 text-ink sm:w-40"
        aria-hidden
      >
        <Starburst points={12} inner={30} className="w-full" />
      </motion.div>
      <motion.div style={{ y: p(sparkY) }} className="pointer-events-none absolute left-[46%] top-16 -z-10 w-10 text-ink sm:w-14" aria-hidden>
        <Sparkle className="w-full" />
      </motion.div>
      <motion.div style={{ y: p(sparkY2) }} className="pointer-events-none absolute bottom-24 right-[12%] -z-10 w-12 text-ink sm:w-20" aria-hidden>
        <Sparkle outline className="w-full" />
      </motion.div>
      <DotGrid cols={10} rows={6} fade className="pointer-events-none absolute right-6 top-8 -z-10 hidden w-40 text-ink md:block" />

      <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-6xl flex-col justify-center gap-6 px-4 py-14 sm:gap-8 sm:py-20">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-wrap items-center gap-2"
        >
          <Tag solid>Issue 01</Tag>
          <Tag className="bg-white">Black &amp; white only</Tag>
          <Tag className="hidden bg-white sm:inline-flex">Photos · Reposts · Songs · DMs</Tag>
        </motion.div>

        <h1 id="hero-title" className="m-0">
          <span className="sr-only">goghi</span>
          <span
            aria-hidden
            className="flex select-none items-end gap-[0.03em] font-display text-[clamp(5.2rem,25vw,19rem)] font-bold leading-[0.82] tracking-tight"
          >
            {LETTERS.map((l, i) => (
              <motion.span
                key={i}
                className={`inline-block origin-bottom ${looks[l.look]}`}
                initial={{ y: "-110%", rotate: l.tilt, opacity: 0 }}
                animate={{ y: 0, rotate: 0, opacity: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 420,
                  damping: 17,
                  mass: 0.9,
                  delay: 0.15 + i * 0.1,
                  opacity: { duration: 0.15, delay: 0.15 + i * 0.1 },
                }}
                whileHover={{ y: -10, rotate: i % 2 ? 5 : -5, transition: { type: "spring", stiffness: 500, damping: 12 } }}
              >
                {l.ch}
              </motion.span>
            ))}
            <motion.span
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.8 }}
              className="mb-[0.1em] ml-[0.05em] inline-block w-[0.32em] self-start text-ink"
            >
              <Asterisk className="nb-spin-slow w-full" />
            </motion.span>
          </span>
        </h1>

        <Typed text={TAGLINE} startAfter={reduce ? 0 : 900} instant={!!reduce} />

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 1.1 }}
          className="max-w-md border-l-[length:var(--stroke)] border-ink bg-white/90 pl-4 text-base leading-relaxed sm:text-lg"
        >
          A black-and-white photo zine for you and your friends. Share a moment, repost the good stuff,
          drop the song that&rsquo;s stuck in your head.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 1.25 }}
          className="flex flex-col items-start gap-4 sm:flex-row sm:items-center"
        >
          <PressLink href="/signup" className="px-6 py-4 text-sm sm:text-base">
            Join your friends
            <ArrowRightIcon className="size-5" />
          </PressLink>
          <Link
            href="/login"
            className="nb-caption px-1 py-2 font-bold underline decoration-2 underline-offset-4 hover:decoration-4"
          >
            I have an account
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

/** Types the tagline out one character at a time, with a blinking block cursor. */
function Typed({ text, startAfter, instant }: { text: string; startAfter: number; instant: boolean }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (instant) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      timer = setInterval(() => {
        setCount((c) => {
          if (c >= text.length && timer) clearInterval(timer);
          return Math.min(c + 1, text.length);
        });
      }, 70);
    }, startAfter);
    return () => {
      clearTimeout(start);
      if (timer) clearInterval(timer);
    };
  }, [text, startAfter, instant]);
  const shown = instant ? text.length : count;

  return (
    <p className="m-0 font-mono text-[clamp(1.25rem,4.4vw,2.4rem)] font-bold leading-none">
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex items-center bg-white/90 pr-1">
        <span>{text.slice(0, shown)}</span>
        <span className="nb-blink ml-1 inline-block h-[0.9em] w-[0.5em] bg-ink" />
      </span>
    </p>
  );
}
