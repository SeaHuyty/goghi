"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Author, FeedPost, FeedPostBase } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { RepostIcon } from "@/components/ui/Icons";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { TitleBar } from "@/components/ui/Window";
import { SongLine } from "@/components/audio/SongLine";
import { EmbeddedPost } from "./EmbeddedPost";
import { InlineComments } from "./InlineComments";
import { MusicMedia } from "./MusicMedia";
import { PostActions } from "./PostActions";
import { PostImages } from "./PostImages";
import { PostMenu } from "./PostMenu";
import { isPlainRepost } from "./post-kind";
import { QuoteCard } from "./QuoteCard";


const profileHref = (author: Pick<Author, "id">) => `/profile/${author.id}`;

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
 * In the feed the comment button opens an inline comment panel under the card.
 * `detail` is the version on the post page: the comments are a section below, caption not linked.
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
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentDelta, setCommentDelta] = useState(0);
  const panelId = useId();
  const reduce = useReducedMotion();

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
        <RepostStrip name={reposter} author={post.author} />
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

  const song = shown.music_url
    ? { title: shown.music?.title ?? "Music", artist: shown.music?.artist ?? shown.music?.author_name ?? null }
    : null;

  const time =
    detail && !plain ? (
      <TimeAgo iso={shown.created_at} className="shrink-0 text-xs text-muted" />
    ) : (
      <Link href={href} className="shrink-0 text-xs text-muted underline-offset-2 hover:text-ink hover:underline">
        <TimeAgo iso={shown.created_at} />
      </Link>
    );

  function handleDeleted() {
    if (onDeleted) onDeleted(shown!.id);
    else if (detail) router.push("/feed");
    else setDeleted(true);
  }

  return (
    <article className="nb-card overflow-hidden" aria-labelledby={`post-${post.id}-author`}>
      <TitleBar title={`${plain ? "repost" : kindOf(shown, quote)} · no.${shown.id.slice(0, 4)}`} code={shown.id} />
      {plain && <RepostStrip name={reposter} author={post.author} />}

      <header className={`flex items-center gap-3 px-4 pb-3 sm:px-5 ${plain ? "pt-2" : "pt-4"}`}>
        <Link href={profileHref(shown.author)} aria-hidden tabIndex={-1} className="shrink-0 rounded-full">
          <Avatar author={shown.author} ring />
        </Link>
        <div className="min-w-0 flex-1 leading-tight">
          <p id={`post-${post.id}-author`} className="flex min-w-0 items-baseline gap-1.5">
            <Link
              href={profileHref(shown.author)}
              className="truncate text-[15px] font-bold decoration-2 underline-offset-2 hover:underline"
            >
              {shown.author.name}
            </Link>
            {song && (
              <>
                <span aria-hidden className="text-xs text-muted">·</span>
                {time}
              </>
            )}
          </p>
          {song ? <SongLine title={song.title} artist={song.artist} className="mt-0.5" /> : time}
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
          {shown.music_url ? <MusicMedia post={shown} /> : hasPhotos && <PostImages images={shown.images} />}

          {shown.caption && <Caption text={shown.caption} href={detail ? undefined : href} large={!hasMedia} />}

          {quote && <EmbeddedPost post={post.original} />}
        </>
      )}

      <div className={`flex flex-col gap-3 p-4 sm:px-5 ${endsWithBorder ? "" : "border-t-2 border-dashed border-ink"}`}>
        <PostActions
          post={shown}
          detail={detail && !plain}
          comments={
            detail
              ? undefined
              : {
                  open: commentsOpen,
                  onToggle: () => setCommentsOpen((o) => !o),
                  panelId,
                  count: shown.comment_count + commentDelta,
                }
          }
        />
        {!detail && (
          <div id={panelId}>
            <AnimatePresence initial={false}>
              {commentsOpen && (
                <motion.section
                  key="comments"
                  aria-label={`Comments on ${shown.author.name}’s post`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={reduce ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="border-t-2 border-dashed border-ink pt-4">
                    <InlineComments
                      postId={shown.id}
                      count={shown.comment_count + commentDelta}
                      autoFocus
                      onPosted={() => setCommentDelta((n) => n + 1)}
                    />
                  </div>
                </motion.section>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </article>
  );
}

function RepostStrip({ name, author }: { name: string; author: Author }) {
  return (
    <p className="nb-caption flex items-center gap-2 px-4 pt-3 font-bold text-muted sm:px-5">
      <span className="nb-ink grid size-5 place-items-center rounded-full" aria-hidden>
        <RepostIcon className="size-3" />
      </span>
      <span className="truncate">
        <Link href={profileHref(author)} className="text-ink underline-offset-2 hover:underline">
          {name}
        </Link>{" "}
        reposted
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
