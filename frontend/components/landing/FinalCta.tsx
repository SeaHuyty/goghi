"use client";

import { motion } from "motion/react";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { Sparkle, Starburst } from "@/components/ui/shapes";
import { PressLink } from "./PressLink";

/** Closing poster: a huge white starburst turning slowly behind the sign-up button. */
export function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="nb-ink on-ink relative isolate overflow-hidden border-y-[length:var(--stroke)] border-ink">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-10 px-4 py-20 text-center sm:py-28">
        <motion.h2
          id="cta-title"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.5 }}
          className="m-0 text-[clamp(2.2rem,8vw,5.5rem)] leading-[0.9]"
        >
          Your feed
          <br />
          is waiting.
        </motion.h2>

        <div className="relative grid size-[min(86vw,26rem)] place-items-center">
          <div className="nb-spin-slow absolute inset-0 text-white" aria-hidden>
            <Starburst points={16} inner={36} className="size-full" />
          </div>
          <Sparkle className="absolute -left-2 top-4 size-8 text-white sm:-left-10 sm:size-12" />
          <Sparkle outline className="absolute -right-1 bottom-6 size-8 text-white sm:-right-8 sm:size-10" />
          <motion.div
            initial={{ scale: 0.6, rotate: -8, opacity: 0 }}
            whileInView={{ scale: 1, rotate: -3, opacity: 1 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.15 }}
            className="relative"
          >
            <PressLink href="/signup" className="px-6 py-5 text-base focus-visible:outline-ink sm:px-8 sm:text-lg">
              Create account
              <ArrowRightIcon className="size-5" />
            </PressLink>
          </motion.div>
        </div>

        <p className="nb-caption m-0 text-grey-300">Free · no ads · black &amp; white forever</p>
      </div>
    </section>
  );
}
