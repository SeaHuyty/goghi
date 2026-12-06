"use client";

import Image from "next/image";
import { motion, type Variants } from "motion/react";
import { CommentIcon, HeartIcon, RepostIcon } from "@/components/ui/Icons";
import { Barcode, DotGrid, Rays, Sparkle, Starburst } from "@/components/ui/shapes";

// All demos are pictures of the feature: hidden from assistive tech, the panel text says the same thing.

const stack: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.16, delayChildren: 0.35 } },
};
const piece: Variants = {
  hidden: (tilt: number) => ({ opacity: 0, y: -36, rotate: tilt }),
  show: { opacity: 1, y: 0, rotate: 0, transition: { type: "spring", stiffness: 380, damping: 20 } },
};

/** 01: a post card that assembles itself piece by piece. */
export function PostDemo() {
  return (
    <motion.div
      aria-hidden
      variants={stack}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.5 }}
      className="relative w-52 -rotate-2"
    >
      <motion.div variants={piece} custom={-10} className="flex items-center gap-2 border-[length:var(--stroke)] border-b-0 border-ink bg-white p-2">
        <span className="nb-ink grid size-7 place-items-center rounded-full font-display text-xs font-bold">D</span>
        <span className="flex flex-1 flex-col gap-1">
          <span className="h-2 w-20 bg-ink" />
          <span className="h-1.5 w-12 bg-grey-300" />
        </span>
      </motion.div>
      <motion.div variants={piece} custom={8} className="nb-photo-fallback relative grid h-24 place-items-center overflow-hidden border-[length:var(--stroke)] border-ink">
        <Image src="/illustrations/selfie.svg" alt="" width={1024} height={768} className="nb-mono-img h-24 w-auto" />
      </motion.div>
      <motion.div variants={piece} custom={-6} className="flex items-center gap-2 border-[length:var(--stroke)] border-t-0 border-ink bg-white p-2">
        <HeartIcon className="size-4" filled />
        <CommentIcon className="size-4" />
        <span className="ml-auto h-1.5 w-14 bg-ink" />
      </motion.div>
      <motion.div
        variants={{
          hidden: { scale: 0, rotate: -120 },
          show: { scale: 1, rotate: 12, transition: { type: "spring", stiffness: 300, damping: 12 } },
        }}
        className="absolute -right-7 -top-7 grid size-16 place-items-center text-ink"
      >
        <Starburst points={12} inner={34} className="absolute inset-0 size-full" />
        <span className="relative font-mono text-[0.65rem] font-bold uppercase text-white">New</span>
      </motion.div>
    </motion.div>
  );
}

function MiniCard({ className = "" }: { className?: string }) {
  return (
    <div className={`w-40 border-[length:var(--stroke)] border-ink bg-white p-2 shadow-[4px_4px_0_0_var(--ink)] ${className}`}>
      <div className="mb-2 flex items-center gap-1.5">
        <span className="size-4 rounded-full bg-ink" />
        <span className="h-1.5 w-14 bg-ink" />
      </div>
      <div className="nb-photo-fallback h-16 border-2 border-ink" />
      <span className="mt-2 block h-1.5 w-24 bg-grey-300" />
    </div>
  );
}

/** 02: two stacked cards, the copy sliding out from behind, and a spinning repost badge. */
export function RepostDemo() {
  return (
    <div aria-hidden className="relative h-40 w-52">
      <motion.div
        className="absolute left-4 top-2"
        initial={{ x: 0, y: 0, rotate: 0 }}
        whileInView={{ x: [0, 34, 34, 0], y: [0, -10, -10, 0], rotate: [0, 7, 7, 0] }}
        transition={{ duration: 3.2, times: [0, 0.3, 0.75, 1], repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
      >
        <MiniCard className="bg-grey-50" />
      </motion.div>
      <div className="absolute left-4 top-2">
        <MiniCard />
      </div>
      <div className="nb-ink absolute -bottom-2 right-0 grid size-14 place-items-center rounded-full border-[length:var(--stroke)] border-ink shadow-[3px_3px_0_0_var(--grey-300)]">
        <motion.span
          className="grid place-items-center"
          animate={{ rotate: 360 }}
          transition={{ duration: 3.2, repeat: Infinity, ease: [0.7, 0, 0.3, 1] }}
        >
          <RepostIcon className="size-7" />
        </motion.span>
      </div>
      <Sparkle className="absolute -left-2 bottom-2 size-6 text-ink" />
    </div>
  );
}

/** A record: black disc, grooves, a white label with an off-centre mark so the spin is visible. */
function Vinyl({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" focusable="false">
      <circle cx="50" cy="50" r="49" fill="#000" />
      <g fill="none" stroke="#555" strokeWidth="0.6">
        {[45, 42, 39, 36, 33, 30, 27, 24].map((r) => (
          <circle key={r} cx="50" cy="50" r={r} />
        ))}
      </g>
      {/* light catching the grooves */}
      <path d="M50 8 A42 42 0 0 1 86 30" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M50 92 A42 42 0 0 1 14 70" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="50" cy="50" r="17" fill="#fff" />
      <path d="M50 33 A17 17 0 0 1 67 50 L50 50Z" fill="#000" />
      <text x="50" y="60.5" textAnchor="middle" fontSize="5" fontWeight="700" fontFamily="monospace" fill="#000">
        GOGHI
      </text>
      <circle cx="50" cy="50" r="2.2" fill="#000" />
    </svg>
  );
}

/** 03: a record slides out of its sleeve and starts spinning. */
export function VinylDemo() {
  return (
    <div aria-hidden className="relative h-36 w-56">
      <motion.div
        className="absolute left-1 top-1 size-34"
        initial={{ x: 0 }}
        whileInView={{ x: 82 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ type: "spring", stiffness: 90, damping: 16, delay: 0.4 }}
      >
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 2.6, repeat: Infinity, ease: "linear" }}>
          <Vinyl className="size-34" />
        </motion.div>
      </motion.div>
      {/* the sleeve sits on top of the record */}
      <div className="absolute left-0 top-0 flex size-36 flex-col justify-between overflow-hidden border-[length:var(--stroke)] border-ink bg-white p-2 shadow-[5px_5px_0_0_var(--ink)]">
        <Rays count={20} className="absolute -right-9 -top-9 size-20 text-ink" />
        <span className="relative font-display text-xl font-bold uppercase leading-none">
          goghi
          <br />
          fm
        </span>
        <DotGrid cols={8} rows={2} fade className="relative w-20 text-ink" />
        <span className="relative flex items-end justify-between">
          <span className="font-mono text-[0.6rem] font-bold uppercase">Side A</span>
          <Barcode seed="side-a" bars={12} className="h-4 w-10 text-ink" />
        </span>
      </div>
    </div>
  );
}
