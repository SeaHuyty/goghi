import type { FeedPost } from "@/lib/types";
import Link from "next/link";
import { CommentIcon, HeartIcon, LayersIcon, MusicIcon, RepostIcon } from "@/components/ui/Icons";
import { EmptyState } from "@/components/ui/EmptyState";
import { isPlainRepost } from "@/components/feed/post-kind";

/** `ownerName` is set when the grid shows someone else's posts (changes the empty state). */
export function PostGrid({ posts, ownerName }: { posts: FeedPost[]; ownerName?: string }) {
  if (posts.length === 0 && ownerName) {
    return (
      <div className="nb-card">
        <EmptyState doodle="plant" title="No posts yet">
          {ownerName} hasn’t shared anything yet.
        </EmptyState>
      </div>
    );
  }
  if (posts.length === 0) {
    return (
      <div className="nb-card">
        <EmptyState
          doodle="plant"
          title="No posts yet"
          action={
            <Link href="/feed#compose" className="nb-btn nb-btn-primary mt-1 px-5 py-2 text-xs">
              Share your first post
            </Link>
          }
        >
          Photos and thoughts you share will show up here.
        </EmptyState>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-3 gap-2 sm:gap-3">
      {posts.map((post) => {
        const plain = isPlainRepost(post);
        // A plain repost shows the post it shares.
        const shown = plain ? post.original : post;
        if (!shown) return null;
        const cover = shown.images[0]?.url ?? shown.music?.thumbnail_url ?? null;
        const caption = shown.caption || shown.music?.title || "";
        const label = [
          plain ? `Repost of ${shown.author.name}:` : "",
          caption || "Untitled post.",
          shown.images.length > 1 ? `${shown.images.length} photos,` : "",
          `${shown.like_count} likes, ${shown.comment_count} comments`,
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <li key={post.id}>
            <Link
              href={`/post/${shown.id}`}
              aria-label={label}
              className="group relative block aspect-square overflow-hidden border-[length:var(--stroke)] border-ink bg-card shadow-brut-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 motion-reduce:transition-none"
            >
              {cover ? (
                // eslint-disable-next-line @next/next/no-img-element -- remote user-supplied URLs
                <img
                  src={cover}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                />
              ) : (
                <span className="flex size-full flex-col p-3 sm:p-4">
                  <span className="font-display text-3xl font-bold leading-none" aria-hidden>
                    “
                  </span>
                  <span className="line-clamp-5 text-xs font-medium leading-relaxed sm:text-sm">{caption}</span>
                </span>
              )}

              <span className="absolute right-2 top-2 flex gap-1" aria-hidden>
                {plain && (
                  <span className="nb-ink grid size-7 place-items-center rounded-full">
                    <RepostIcon className="size-4" />
                  </span>
                )}
                {shown.music_url && (
                  <span className="nb-ink grid size-7 place-items-center rounded-full">
                    <MusicIcon className="size-4" />
                  </span>
                )}
                {shown.images.length > 1 && (
                  <span className="nb-ink grid size-7 place-items-center rounded-full">
                    <LayersIcon className="size-4" />
                  </span>
                )}
              </span>

              <span
                aria-hidden
                className="absolute inset-0 flex items-center justify-center gap-4 bg-ink/80 font-mono text-sm font-bold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
              >
                <span className="flex items-center gap-1"><HeartIcon filled className="size-4" />{shown.like_count}</span>
                <span className="flex items-center gap-1"><CommentIcon className="size-4" />{shown.comment_count}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
