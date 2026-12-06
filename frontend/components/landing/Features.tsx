"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { TitleBar } from "@/components/ui/Window";
import { Chevrons } from "@/components/ui/shapes";
import { PostDemo, RepostDemo, VinylDemo } from "./FeatureDemos";

const FEATURES = [
  {
    no: "01",
    title: "Post",
    body: "Up to a handful of photos and a caption. Your friends see it in their feed, like it and talk about it.",
    demo: <PostDemo />,
    tilt: -6,
  },
  {
    no: "02",
    title: "Repost",
    body: "Found something good? Pass it on to your followers with one tap. The original poster keeps the credit.",
    demo: <RepostDemo />,
    tilt: 5,
  },
  {
    no: "03",
    title: "Music",
    body: "Attach the song you can’t stop playing. Every post can carry a track for your friends to press play on.",
    demo: <VinylDemo />,
    tilt: -4,
  },
] as const;

/** "01 POST / 02 REPOST / 03 MUSIC": panels that slide and untwist into place on scroll. */
export function Features() {
  return (
    <section aria-labelledby="features-title" className="mx-auto w-full max-w-6xl px-4 py-16 sm:py-24">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <h2 id="features-title" className="m-0 text-[clamp(2.2rem,7vw,4.5rem)] leading-[0.9]">
          Three things.
          <br />
          <span className="nb-ink mt-2 inline-block px-2 pb-1">Done loud.</span>
        </h2>
        <Chevrons count={7} className="h-6 w-40 text-ink" />
      </div>
      <ol className="grid list-none gap-8 p-0 md:grid-cols-3 md:gap-6">
        {FEATURES.map((f, i) => (
          <Panel key={f.no} index={i} no={f.no} title={f.title} body={f.body} tilt={f.tilt}>
            {f.demo}
          </Panel>
        ))}
      </ol>
    </section>
  );
}

function Panel({
  index,
  no,
  title,
  body,
  tilt,
  children,
}: {
  index: number;
  no: string;
  title: string;
  body: string;
  tilt: number;
  children: ReactNode;
}) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 80, rotate: tilt }}
      whileInView={{ opacity: 1, y: 0, rotate: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ type: "spring", stiffness: 160, damping: 20, delay: index * 0.12 }}
      className="nb-card flex flex-col overflow-hidden"
    >
      <TitleBar title={`${no} / ${title}`} code={`feature-${no}`} />
      <div className="relative grid h-60 place-items-center overflow-hidden border-b-[length:var(--stroke)] border-ink bg-grey-50">
        {children}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="m-0 flex items-baseline gap-3 text-3xl">
          <span className="font-mono text-base text-grey-600">{no}</span>
          {title}
        </h3>
        <p className="m-0 leading-relaxed">{body}</p>
      </div>
    </motion.li>
  );
}
