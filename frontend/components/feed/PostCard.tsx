import Link from "next/link";
import type { FeedPost } from "@/lib/types";
import { timeAgo } from "@/lib/time";
import { Avatar } from "@/components/ui/Avatar";
import { TitleBar, type Tone } from "@/components/ui/Window";
import { PostImages } from "./PostImages";
import { PostActions } from "./PostActions";
import { CommentForm } from "./CommentForm";

/** One post. `detail` is the version on the post page: no inline comment box, caption not linked. */
const TONES: Tone[] = ["yellow", "pink", "cyan", "mint", "lilac"];
const toneOf = (id: string) => TONES[[...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % TONES.length];

export function PostCard({ post, detail = false }: { post: FeedPost; detail?: boolean }) {
  const kind = post.images.length > 1 ? "album" : post.images.length === 1 ? "photo" : "note";
  return (
    <article className="nb-card overflow-hidden">
      <TitleBar title={`${kind}_${post.id.slice(0, 4)}.${kind === "note" ? "txt" : "jpg"}`} tone={toneOf(post.id)} />
      <header className="flex items-center gap-3 px-4 pb-3 pt-4">
        <Avatar author={post.author} ring />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[15px] font-bold">{post.author.name}</p>
          <time dateTime={post.created_at} className="font-mono text-xs text-muted" suppressHydrationWarning>
            {timeAgo(post.created_at)}
          </time>
        </div>
      </header>

      {post.caption &&
        (detail ? (
          <p className="whitespace-pre-line px-4 pb-4 text-base leading-relaxed">{post.caption}</p>
        ) : (
          <Link href={`/post/${post.id}`} className="block whitespace-pre-line px-4 pb-4 text-[15px] leading-relaxed hover:underline decoration-2 underline-offset-4">
            {post.caption}
          </Link>
        ))}

      <PostImages images={post.images} />

      <div className="flex flex-col gap-3 p-4">
        <PostActions
          postId={post.id}
          initialLiked={post.liked_by_me}
          initialCount={post.like_count}
          commentCount={post.comment_count}
        />
        {!detail && <CommentForm postId={post.id} />}
      </div>
    </article>
  );
}
