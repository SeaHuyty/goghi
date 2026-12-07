"use client";

import "./feed.css";
import { useRef, useState } from "react";
import { motion } from "motion/react";
import type { FeedPostBase, MusicMeta } from "@/lib/types";
import { parseMusicUrl, PROVIDER_NAMES, type MusicEmbed } from "@/lib/music";
import { Asterisk } from "@/components/ui/shapes";
import { AudioProvider, useAudioControls, useAudioTrack } from "@/components/audio/AudioProvider";
import { ExternalIcon } from "@/components/audio/icons";
import { MusicIcon } from "@/components/ui/Icons";
import { SoundControls } from "@/components/audio/SoundControls";
import { Vinyl } from "@/components/audio/Vinyl";
import "@/components/audio/audio.css";
import { PostImages } from "./PostImages";

type Props = { post: FeedPostBase };

/**
 * A post's media when it has a music link, Instagram-style: the photos (or, for a music-only post,
 * a square cover with our vinyl peeking out) with a sound button and a progress bar on top.
 * The song's 30-second preview plays in the page's AudioProvider. Without a preview, a compact
 * strip offers the provider's official player on click.
 * Outside an AudioProvider (e.g. a profile) the card gets its own tap-to-play player.
 */
export function MusicMedia(props: Props) {
  const controls = useAudioControls();
  if (!controls) {
    return (
      <AudioProvider autoplay={false}>
        <MusicMediaInner {...props} />
      </AudioProvider>
    );
  }
  return <MusicMediaInner {...props} />;
}

function MusicMediaInner({ post }: Props) {
  const embed = parseMusicUrl(post.music_url);
  const meta = post.music;
  const preview = meta?.preview_url ?? null;
  const box = useRef<HTMLDivElement>(null);
  const track = useAudioTrack(preview, box);
  const hasPhotos = post.images.length > 0;

  if (!embed) return hasPhotos ? <PostImages images={post.images} /> : null;

  const provider = PROVIDER_NAMES[embed.provider];
  const title = meta?.title ?? `${provider} link`;

  return (
    <div>
      <div ref={box} className="relative">
        {hasPhotos ? (
          <PostImages images={post.images} />
        ) : (
          <Cover meta={meta} spinning={track.playing} title={title} />
        )}
        {preview && <SoundControls track={track} title={title} />}
      </div>
      <Attribution embed={embed} url={post.music_url!} hasPreview={!!preview} title={title} />
    </div>
  );
}

/** Square cover for a music-only post: album art (in colour) with the record sliding out and spinning while it plays. */
function Cover({ meta, spinning, title }: { meta: MusicMeta | null; spinning: boolean; title: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const candidate = meta?.artwork_url ?? meta?.thumbnail_url ?? null;
  const art = candidate && candidate !== failed ? candidate : null;

  return (
    <div
      className="feed-halftone relative grid aspect-square place-items-center overflow-hidden border-y-[length:var(--stroke)] border-ink"
      role="img"
      aria-label={`Cover: ${meta?.artist ? `${meta.artist} · ` : ""}${title}`}
    >
      {/* sleeve + record: the box leaves room on the right for the record once it has slid out */}
      <div className="relative w-[78%] -translate-x-[9%]">
        <motion.div
          className="absolute left-[4%] top-[4%] z-0 aspect-square w-[72%]"
          initial={{ x: "0%" }}
          whileInView={{ x: "40%" }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ type: "spring", stiffness: 70, damping: 16, delay: 0.15 }}
        >
          <div className={`audio-spin size-full ${spinning ? "is-playing" : ""}`}>
            <Vinyl className="size-full" />
          </div>
        </motion.div>
        <div className="relative z-10 aspect-square w-[80%] overflow-hidden border-[length:var(--stroke)] border-ink bg-card shadow-[var(--shadow)]">
          {art ? (
            // eslint-disable-next-line @next/next/no-img-element -- remote album art (mzstatic / provider CDN)
            <img
              src={art}
              alt=""
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setFailed(art)}
              className="size-full object-cover"
            />
          ) : (
            <div className="grid size-full place-items-center bg-card">
              <span className="nb-ink grid size-1/3 place-items-center rounded-full">
                <Asterisk className="size-1/2" />
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Where the song is from ("From Spotify") and a link to it there; the preview itself may be borrowed
 * from another catalogue, so it is not named. Without a preview: the provider's own
 * player, loaded only after the user asks for it.
 */
function Attribution({ embed, url, hasPreview, title }: { embed: MusicEmbed; url: string; hasPreview: boolean; title: string }) {
  const [player, setPlayer] = useState(false);
  const provider = PROVIDER_NAMES[embed.provider];

  return (
    <div className="border-b-[length:var(--stroke)] border-ink bg-card">
      <div className="nb-caption flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1 px-4 py-1.5 text-[10px] font-bold sm:px-5">
        {hasPreview ? (
          <span className="inline-flex items-center gap-1.5 text-muted">
            <MusicIcon className="size-3" /> From {provider}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setPlayer((v) => !v)}
            aria-expanded={player}
            className="nb-btn px-2.5 py-0.5 text-[10px]"
          >
            {player ? "Hide player" : `▶ Play on ${provider}`}
          </button>
        )}
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto inline-flex items-center gap-1 underline-offset-2 hover:underline"
        >
          Open in {provider} <ExternalIcon className="size-3" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
      {player && (
        <div className="overflow-hidden border-t-[length:var(--stroke)] border-ink bg-ink">
          <iframe
            src={embed.embedUrl}
            title={`${provider} player: ${title}`}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            style={embed.height ? { height: embed.provider === "spotify" ? 152 : Math.min(embed.height, 232) } : undefined}
            className={`block w-full border-0 ${embed.height ? "" : "aspect-video"}`}
          />
        </div>
      )}
    </div>
  );
}
