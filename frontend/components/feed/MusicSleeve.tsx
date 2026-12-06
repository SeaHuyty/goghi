"use client";

import "./feed.css";
import { useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import type { MusicMeta } from "@/lib/types";
import { parseMusicUrl, PROVIDER_NAMES } from "@/lib/music";
import { Asterisk } from "@/components/ui/shapes";

/** Black vinyl record with grooves and a white label carrying an asterisk. */
function Vinyl({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <circle cx="100" cy="100" r="99" fill="#000" />
      {[90, 82, 74, 66, 58, 50].map((r) => (
        <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#fff" strokeOpacity={r % 16 === 2 ? 0.28 : 0.14} strokeWidth="1" />
      ))}
      {/* light catch, so the spin is visible */}
      <path d="M100 12 A88 88 0 0 1 176 56" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
      <circle cx="100" cy="100" r="34" fill="#fff" />
      <circle cx="100" cy="100" r="34" fill="none" stroke="#000" strokeWidth="2" />
      <g transform="translate(78 78) scale(0.44)">
        {[0, 45, 90, 135].map((a) => (
          <rect key={a} x="40" y="2" width="20" height="96" rx="10" fill="#000" transform={`rotate(${a} 50 50)`} />
        ))}
      </g>
      <circle cx="100" cy="100" r="4" fill="#fff" stroke="#000" strokeWidth="2" />
    </svg>
  );
}

/**
 * A post's music link as a record sleeve: the cover (first photo, else the provider's thumbnail,
 * else a halftone pattern), a vinyl that slides out and spins while in view, the title, and the
 * provider's official player below. `compact` is used under a photo carousel.
 */
export function MusicSleeve({
  url,
  meta,
  coverUrl,
  compact = false,
}: {
  url: string;
  meta: MusicMeta | null;
  /** The post's first photo; wins over the provider's thumbnail. */
  coverUrl?: string | null;
  compact?: boolean;
}) {
  const embed = parseMusicUrl(url);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const reduce = useReducedMotion();
  const [coverFailed, setCoverFailed] = useState<string | null>(null);

  if (!embed) return null;

  const provider = PROVIDER_NAMES[embed.provider];
  const title = meta?.title ?? `${provider} link`;
  const artist = meta?.author_name ?? null;
  const candidate = coverUrl || meta?.thumbnail_url || null;
  const cover = candidate && candidate !== coverFailed ? candidate : null;

  return (
    <figure className="border-y-[length:var(--stroke)] border-ink bg-grey-50">
      <div
        ref={ref}
        className={`flex gap-4 overflow-hidden ${compact ? "items-center p-4" : "flex-col p-5 sm:flex-row sm:items-center sm:p-6"}`}
      >
        {/* sleeve + record: the box is wide enough for the record once it has slid out */}
        <div className={`relative shrink-0 ${compact ? "w-32 sm:w-36" : "w-[80%] max-w-80 sm:w-[58%]"}`}>
          <motion.div
            className="absolute left-[3%] top-[4.2%] z-0 aspect-square w-[66%]"
            initial={{ x: "0%" }}
            whileInView={{ x: "42%" }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ type: "spring", stiffness: 70, damping: 16, delay: 0.15 }}
          >
            <motion.div
              className="size-full"
              animate={inView && !reduce ? { rotate: 360 } : { rotate: 0 }}
              transition={inView && !reduce ? { duration: 3.2, ease: "linear", repeat: Infinity } : { duration: 0 }}
            >
              <Vinyl className="size-full" />
            </motion.div>
          </motion.div>

          <div className="relative z-10 aspect-square w-[72%] overflow-hidden border-[length:var(--stroke)] border-ink bg-card shadow-[var(--shadow-sm)]">
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element -- remote cover art / user photo
              <img
                src={cover}
                alt=""
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setCoverFailed(cover)}
                className="size-full object-cover"
              />
            ) : (
              <div className="feed-halftone grid size-full place-items-center">
                <span className="nb-ink grid size-1/3 place-items-center rounded-full">
                  <Asterisk className="size-1/2" />
                </span>
              </div>
            )}
          </div>
        </div>

        <figcaption className="relative z-10 min-w-0 flex-1">
          <span className="nb-ink nb-caption inline-flex items-center gap-1.5 px-2 py-1 font-bold">
            <span aria-hidden>♫</span> Now playing
          </span>
          <p className={`mt-2 line-clamp-3 break-words font-display font-bold leading-tight ${compact ? "text-base" : "text-xl"}`}>
            {title}
          </p>
          {artist && <p className="mt-1 truncate text-sm text-muted">{artist}</p>}
          <p className="nb-caption mt-2 font-bold text-muted">via {provider}</p>
        </figcaption>
      </div>

      <div className="border-t-[length:var(--stroke)] border-ink bg-card">
        <iframe
          src={embed.embedUrl}
          title={`${provider} player: ${title}`}
          loading="lazy"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          style={embed.height ? { height: compact ? Math.min(embed.height, 152) : embed.height } : undefined}
          className={`block w-full border-0 ${embed.height ? "" : "aspect-video"}`}
        />
      </div>
    </figure>
  );
}
