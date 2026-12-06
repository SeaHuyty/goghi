import type { Post } from "@/lib/types";
import Link from "next/link";
import { CommentIcon, HeartIcon, LayersIcon } from "@/components/ui/Icons";
import { EmptyState } from "@/components/ui/EmptyState";

export function PostGrid({ posts }: { posts: Post[] }) {
  if (posts.length === 0) {
    return (
      <div className="nb-card">
        <EmptyState
          doodle="plant"
          title="No posts yet"
          action={
            <Link href="/#compose" className="nb-btn nb-btn-primary mt-1 px-5 py-2 text-xs">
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
        const cover = post.images[0];
        return (
          <li key={post.id}>
            <Link
              href={`/post/${post.id}`}
              aria-label={`${post.caption || "Untitled post"}. ${post.images.length > 1 ? `${post.images.length} photos, ` : ""}${post.like_count} likes, ${post.comment_count} comments`}
              className="group relative block aspect-square overflow-hidden border-[length:var(--stroke)] border-ink bg-card shadow-brut-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 motion-reduce:transition-none"
            >
              {cover ? (
                // eslint-disable-next-line @next/next/no-img-element -- remote user-supplied URLs
                <img
                  src={cover.url}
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
                  <span className="line-clamp-5 text-xs font-medium leading-relaxed sm:text-sm">{post.caption}</span>
                </span>
              )}

              {post.images.length > 1 && (
                <span className="nb-ink absolute right-2 top-2 grid size-7 place-items-center rounded-full" aria-hidden>
                  <LayersIcon className="size-4" />
                </span>
              )}

              <span
                aria-hidden
                className="absolute inset-0 flex items-center justify-center gap-4 bg-ink/80 font-mono text-sm font-bold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
              >
                <span className="flex items-center gap-1"><HeartIcon filled className="size-4" />{post.like_count}</span>
                <span className="flex items-center gap-1"><CommentIcon className="size-4" />{post.comment_count}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
