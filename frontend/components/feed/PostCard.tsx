"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FeedPost, FeedPostBase } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { RepostIcon } from "@/components/ui/Icons";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { TitleBar } from "@/components/ui/Window";
import { CommentForm } from "./CommentForm";
import { EmbeddedPost } from "./EmbeddedPost";
import { MusicSleeve } from "./MusicSleeve";
import { PostActions } from "./PostActions";
import { PostImages } from "./PostImages";
import { PostMenu } from "./PostMenu";
import { isPlainRepost } from "./post-kind";
import { QuoteCard } from "./QuoteCard";


function kindOf(post: FeedPostBase, quote: boolean) {
  if (quote) return "quote";
  if (post.music_url) return "music";
  if (post.images.length > 1) return `album · ${post.images.length} photos`;
  if (post.images.length === 1) return "photo";
  return "note";
}

/**
 * One post, Instagram-style: author row with a menu, media first (photos and/or a music sleeve),
 * then the caption, the quoted post, and the actions. Text-only posts are set as a QuoteCard.
 * A plain repost shows a "… reposted" strip above the original post.
 * `detail` is the version on the post page: no inline comment box, caption not linked.
 */
export function PostCard({
  post,
  viewerId,
  detail = false,
  onDeleted,
}: {
  post: FeedPost;
  viewerId: string;
  detail?: boolean;
  /** Called after the viewer deleted this post; by default the card hides itself (or leaves the post page). */
  onDeleted?: (postId: string) => void;
}) {
  const router = useRouter();
  const [deleted, setDeleted] = useState(false);

  const plain = isPlainRepost(post);
  // What the card shows: the original for a plain repost, else the post itself.
  const shown: FeedPostBase | null = plain ? post.original : post;
  const quote = !plain && !!post.repost_of;

  if (deleted) return null;

  const reposter = post.author.id === viewerId ? "You" : post.author.name;

  if (!shown) {
    // A plain repost whose original was deleted.
    return (
      <article className="nb-card overflow-hidden" aria-label={`${reposter} reposted a deleted post`}>
        <TitleBar title={`repost · no.${post.id.slice(0, 4)}`} code={post.id} />
        <RepostStrip name={reposter} />
        <div className="pt-3">
          <EmbeddedPost post={null} missing />
        </div>
      </article>
    );
  }

  const href = `/post/${shown.id}`;
  const hasPhotos = shown.images.length > 0;
  const hasMedia = hasPhotos || !!shown.music_url;
  const textOnly = !hasMedia && !quote && !!shown.caption;
  // The QuoteCard and the media blocks draw their own bottom border.
  const endsWithBorder = textOnly || (hasMedia && !shown.caption && !quote);

  function handleDeleted() {
    if (onDeleted) onDeleted(shown!.id);
    else if (detail) router.push("/feed");
    else setDeleted(true);
  }

  return (
    <article className="nb-card overflow-hidden" aria-labelledby={`post-${post.id}-author`}>
      <TitleBar title={`${plain ? "repost" : kindOf(shown, quote)} · no.${shown.id.slice(0, 4)}`} code={shown.id} />
      {plain && <RepostStrip name={reposter} />}

      <header className={`flex items-center gap-3 px-4 pb-3 sm:px-5 ${plain ? "pt-2" : "pt-4"}`}>
        <Avatar author={shown.author} ring />
        <div className="min-w-0 flex-1 leading-tight">
          <p id={`post-${post.id}-author`} className="truncate text-[15px] font-bold">
            {shown.author.name}
          </p>
          {detail && !plain ? (
            <TimeAgo iso={shown.created_at} className="text-xs text-muted" />
          ) : (
            <Link href={href} className="text-xs text-muted underline-offset-2 hover:text-ink hover:underline">
              <TimeAgo iso={shown.created_at} />
            </Link>
          )}
        </div>
        <PostMenu
          postId={shown.id}
          authorName={shown.author.name}
          canDelete={shown.user_id === viewerId}
          onDeleted={handleDeleted}
        />
      </header>

      {textOnly ? (
        <QuoteCard text={shown.caption} href={detail ? undefined : href} />
      ) : (
        <>
          {hasPhotos && <PostImages images={shown.images} />}
          {shown.music_url && (
            <div className={hasPhotos ? "-mt-[var(--stroke)]" : ""}>
              <MusicSleeve url={shown.music_url} meta={shown.music} coverUrl={shown.images[0]?.url} compact={hasPhotos} />
            </div>
          )}

          {shown.caption && <Caption text={shown.caption} href={detail ? undefined : href} large={!hasMedia} />}

          {quote && <EmbeddedPost post={post.original} />}
        </>
      )}

      <div className={`flex flex-col gap-3 p-4 sm:px-5 ${endsWithBorder ? "" : "border-t-2 border-dashed border-ink"}`}>
        <PostActions post={shown} detail={detail && !plain} />
        {!detail && <CommentForm postId={shown.id} />}
      </div>
    </article>
  );
}

function RepostStrip({ name }: { name: string }) {
  return (
    <p className="nb-caption flex items-center gap-2 px-4 pt-3 font-bold text-muted sm:px-5">
      <span className="nb-ink grid size-5 place-items-center rounded-full" aria-hidden>
        <RepostIcon className="size-3" />
      </span>
      <span className="truncate">
        <span className="text-ink">{name}</span> reposted
      </span>
    </p>
  );
}

function Caption({ text, href, large }: { text: string; href?: string; large: boolean }) {
  const cls = `block whitespace-pre-line break-words px-5 pb-5 pt-4 leading-relaxed ${large ? "text-lg" : "text-[15px]"}`;
  if (!href) return <p className={cls}>{text}</p>;
  return (
    <Link href={href} className={`${cls} decoration-2 underline-offset-4 hover:underline`}>
      {text}
    </Link>
  );
}
