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
  return (
    <Link
      href={`/post/${post.id}`}
      aria-label={`Quoted post by ${post.author.name}: ${post.caption || "open post"}`}
      className="mx-5 mb-5 flex gap-3 border-[length:var(--stroke)] border-ink bg-grey-50 p-3 transition-[transform,box-shadow] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-sm)] motion-reduce:transition-none"
    >
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <Avatar author={post.author} size="sm" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-bold">{post.author.name}</span>
            <TimeAgo iso={post.created_at} className="text-xs text-muted" />
          </span>
        </span>
        {post.caption && (
          <span className="mt-2 line-clamp-3 whitespace-pre-line break-words text-sm leading-relaxed">{post.caption}</span>
        )}
        <span className="mt-2 flex flex-wrap gap-1.5 empty:hidden">
          {post.images.length > 1 && (
            <span className="nb-tag gap-1">
              <LayersIcon className="size-3" /> {post.images.length} photos
            </span>
          )}
          {post.music_url && (
            <span className="nb-tag gap-1">
              <MusicIcon className="size-3" /> {post.music?.title ?? "Music"}
            </span>
          )}
          {post.repost_of && post.caption && (
            <span className="nb-tag gap-1">
              <QuoteIcon className="size-3" /> Quote
            </span>
          )}
        </span>
      </span>
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element -- remote user-supplied URLs
        <img
          src={cover.url}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="size-20 shrink-0 border-2 border-ink object-cover sm:size-24"
        />
      )}
    </Link>
  );
}
