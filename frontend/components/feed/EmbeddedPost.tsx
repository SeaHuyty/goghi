import Link from "next/link";
import type { FeedPostBase } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { LayersIcon, MusicIcon, QuoteIcon } from "@/components/ui/Icons";
import { TimeAgo } from "@/components/ui/TimeAgo";

/** The post a quote repost shares: a compact bordered preview that links to it. */
export function EmbeddedPost({ post, missing = false }: { post: FeedPostBase | null; missing?: boolean }) {
  if (!post || missing) {
    return (
      <div className="nb-photo-fallback mx-5 mb-5 grid place-items-center border-[length:var(--stroke)] border-dashed border-ink px-4 py-6">
        <span className="nb-tag border-ink bg-card text-ink">✕ This post was deleted</span>
      </div>
    );
  }

  const cover = post.images[0];
  const song = post.music ? [post.music.artist, post.music.title].filter(Boolean).join(" · ") : "Music";
  return (
    // The whole box opens the quoted post (stretched link); the author's name and avatar sit above it and open their profile.
    <div className="group/embed relative mx-5 mb-5 flex gap-3 border-[length:var(--stroke)] border-ink bg-grey-50 p-3 transition-[transform,box-shadow] has-[a.embed-main:hover]:-translate-x-0.5 has-[a.embed-main:hover]:-translate-y-0.5 has-[a.embed-main:hover]:shadow-[var(--shadow-sm)] motion-reduce:transition-none">
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <Link href={`/profile/${post.author.id}`} aria-hidden tabIndex={-1} className="relative z-10 shrink-0">
            <Avatar author={post.author} size="sm" />
          </Link>
          <span className="min-w-0 leading-tight">
            <Link
              href={`/profile/${post.author.id}`}
              className="relative z-10 block truncate text-sm font-bold underline-offset-2 hover:underline"
            >
              {post.author.name}
            </Link>
            <TimeAgo iso={post.created_at} className="text-xs text-muted" />
          </span>
        </span>
        <Link
          href={`/post/${post.id}`}
          aria-label={`Quoted post by ${post.author.name}: ${post.caption || "open post"}`}
          className="embed-main block after:absolute after:inset-0 after:content-['']"
        >
          {post.caption && (
            <span className="mt-2 line-clamp-3 whitespace-pre-line break-words text-sm leading-relaxed">{post.caption}</span>
          )}
        </Link>
        <span className="mt-2 flex flex-wrap gap-1.5 empty:hidden">
          {post.images.length > 1 && (
            <span className="nb-tag gap-1">
              <LayersIcon className="size-3" /> {post.images.length} photos
            </span>
          )}
          {post.music_url && (
            <span className="nb-tag max-w-full gap-1">
              <MusicIcon className="size-3 shrink-0" /> <span className="truncate">{song}</span>
            </span>
          )}
          {post.repost_of && post.caption && (
            <span className="nb-tag gap-1">
              <QuoteIcon className="size-3" /> Quote
            </span>
          )}
        </span>
      </span>
      {(cover || post.music?.artwork_url) && (
        // eslint-disable-next-line @next/next/no-img-element -- remote user-supplied URLs / album art
        <img
          src={cover?.url ?? post.music!.artwork_url!}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="size-20 shrink-0 border-2 border-ink object-cover sm:size-24"
        />
      )}
    </div>
  );
}
