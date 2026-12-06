"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Tag } from "@/components/ui/Label";
import { Asterisk, Barcode, Sparkle, Starburst } from "@/components/ui/shapes";
import { PosterGrid } from "./PosterGrid";

/**
 * Black poster beside the auth forms (a short banner on phones): turning starburst,
 * a floor grid running to the horizon and the one big line.
 */
export function AuthPoster() {
  return (
    <aside className="nb-ink on-ink relative isolate flex min-h-52 flex-col justify-between gap-6 overflow-hidden border-b-[length:var(--stroke)] border-ink p-5 sm:min-h-64 sm:p-8 lg:min-h-dvh lg:justify-start lg:border-b-0 lg:border-r-[length:var(--stroke)] lg:p-12">
      {/* floor grid: lower part of the panel */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/2 text-grey-600 opacity-50 lg:h-[38%] lg:opacity-100">
        <PosterGrid className="size-full" />
      </div>
      <motion.div
        className="pointer-events-none absolute -right-16 -top-16 -z-10 w-48 text-white sm:w-64 lg:-right-28 lg:-top-28 lg:w-[24rem]"
        animate={{ rotate: 360 }}
        transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
        aria-hidden
      >
        <Starburst points={16} inner={34} className="w-full" />
      </motion.div>
      <Sparkle className="pointer-events-none absolute bottom-[38%] right-[18%] -z-10 hidden size-10 text-white lg:block" />
      <Sparkle outline className="pointer-events-none absolute left-[55%] top-[30%] -z-10 hidden size-7 text-white lg:block" />

      <Link href="/" className="group flex w-fit items-center gap-1.5 bg-white px-2 py-0.5 font-display text-xl font-bold uppercase text-ink" aria-label="goghi, home">
        goghi
        <Asterisk className="size-3 transition-transform duration-300 group-hover:rotate-45 motion-reduce:transition-none" />
      </Link>

      {/* difference blending keeps the white text readable where it crosses the white starburst */}
      <div className="flex flex-col gap-4 mix-blend-difference lg:my-auto lg:pb-[30vh]">
        <div className="flex flex-wrap gap-2 [&>*]:bg-ink">
          <Tag>Live</Tag>
          <Tag>B/W only</Tag>
          <Tag className="hidden sm:inline-flex">Photos · songs · DMs</Tag>
        </div>
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="m-0 max-w-[14ch] font-display text-[clamp(2rem,7vw,5rem)] font-bold uppercase leading-[0.88]"
        >
          Your friends are <span className="inline-block bg-white px-1.5 leading-[0.95] text-ink">already</span> here.
        </motion.p>
        <div className="hidden items-center gap-3 lg:flex">
          <Barcode seed="goghi-auth" bars={24} className="h-6 w-28 text-white" />
          <span className="nb-caption text-grey-300">Scan in · say hi</span>
        </div>
      </div>
    </aside>
  );
}
