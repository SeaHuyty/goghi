"use client";

import { Avatar } from "@/components/ui/Avatar";
import { MusicIcon } from "@/components/ui/Icons";
import { TitleBar } from "@/components/ui/Window";
import { Asterisk } from "@/components/ui/shapes";
import { FlightBar, type PendingPost } from "./PostFlight";

/** Top of the feed while a post uploads: what you wrote, dimmed, with live progress. */
export function PendingPostCard({ post }: { post: PendingPost }) {
  return (
    <article className="nb-card pending-sweep overflow-hidden" aria-busy="true" aria-label="Your post is being published">
      <TitleBar title={<span className="flex items-center gap-1.5">Posting<span className="nb-blink" aria-hidden>_</span></span>} code="pending" />
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-3">
          <Avatar author={post.author} ring />
          <p className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-sm font-bold">{post.author.name}</span>
            <span className="nb-caption flex items-center gap-1.5 text-muted">
              <Asterisk className="nb-spin size-3" /> {post.label}
            </span>
          </p>
        </div>

        {post.caption && <p className="line-clamp-3 whitespace-pre-line text-sm opacity-70">{post.caption}</p>}

        {post.images.length > 0 && (
          <ul className="grid grid-cols-3 gap-2" aria-label="Photos uploading">
            {post.images.slice(0, 3).map((src, i) => (
              <li key={src} className="relative aspect-square overflow-hidden border-[length:var(--stroke)] border-ink">
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                <img src={src} alt="" className="size-full object-cover opacity-60 grayscale" />
                {i === 2 && post.images.length > 3 && (
                  <span className="nb-ink absolute inset-0 grid place-items-center font-display text-lg font-bold">
                    +{post.images.length - 3}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        {post.music && (
          <p className="nb-caption flex items-center gap-1.5 font-bold">
            <MusicIcon className="size-3.5" /> Song attached
          </p>
        )}

        <FlightBar value={post.progress} busy />
      </div>
    </article>
  );
}
