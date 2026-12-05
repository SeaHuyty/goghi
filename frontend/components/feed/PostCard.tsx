import Link from "next/link";
import type { FeedPost } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { TitleBar } from "@/components/ui/Window";
import { PostImages } from "./PostImages";
import { PostActions } from "./PostActions";
import { CommentForm } from "./CommentForm";

/** One post. `detail` is the version on the post page: no inline comment box, caption not linked. */
export function PostCard({ post, detail = false }: { post: FeedPost; detail?: boolean }) {
  const kind = post.images.length > 1 ? `album · ${post.images.length} photos` : post.images.length === 1 ? "photo" : "note";
  return (
    <article className="nb-card overflow-hidden" aria-labelledby={`post-${post.id}-author`}>
      <TitleBar title={`${kind} · no.${post.id.slice(0, 4)}`} code={post.id} />
      <header className="flex items-center gap-3 px-4 pb-3 pt-4">
        <Avatar author={post.author} ring />
        <div className="min-w-0 flex-1 leading-tight">
          <p id={`post-${post.id}-author`} className="truncate text-[15px] font-bold">
            {post.author.name}
          </p>
          {detail ? (
            <TimeAgo iso={post.created_at} className="text-xs text-muted" />
          ) : (
            <Link href={`/post/${post.id}`} className="text-xs text-muted underline-offset-2 hover:text-ink hover:underline">
              <TimeAgo iso={post.created_at} />
            </Link>
          )}
        </div>
      </header>

      {post.caption &&
        (detail ? (
          <p className="whitespace-pre-line break-words px-4 pb-4 text-base leading-relaxed">{post.caption}</p>
        ) : (
          <Link
            href={`/post/${post.id}`}
            className="block whitespace-pre-line break-words px-4 pb-4 text-[15px] leading-relaxed decoration-2 underline-offset-4 hover:underline"
          >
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
          detail={detail}
        />
        {!detail && <CommentForm postId={post.id} />}
      </div>
    </article>
  );
}
