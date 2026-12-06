"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { FeedPostBase } from "@/lib/types";
import { quotePost, repost, setLiked, undoRepost } from "@/lib/api/actions";
import { CommentIcon, HeartIcon, QuoteIcon, RepostIcon, ShareIcon } from "@/components/ui/Icons";
import { Asterisk } from "@/components/ui/shapes";
import { menuItem, menuPanel, useMenu } from "./useMenu";

type Props = {
  /** The post the buttons act on (for a plain repost: the original). */
  post: FeedPostBase;
  /** On the post page the comment button jumps to the comments below instead of opening the page. */
  detail?: boolean;
  /** In the feed: the comment button opens the card's inline comment panel. */
  comments?: { open: boolean; onToggle: () => void; panelId: string; count: number };
};

const plural = (n: number, one: string, many: string) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** Six small asterisks that fly out of the heart on like. */
function Burst({ id }: { id: number }) {
  return (
    <span className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
        return (
          <motion.span
            key={`${id}-${i}`}
            className="absolute -ml-1.5 -mt-1.5 block size-3 text-ink"
            // white outline, so the ink asterisks read over the black button too
            style={{ filter: "drop-shadow(1px 0 0 #fff) drop-shadow(-1px 0 0 #fff) drop-shadow(0 1px 0 #fff) drop-shadow(0 -1px 0 #fff)" }}
            initial={{ x: 0, y: 0, scale: 0.3, opacity: 1, rotate: 0 }}
            animate={{ x: Math.cos(a) * 26, y: Math.sin(a) * 26, scale: 1, opacity: 0, rotate: 90 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <Asterisk className="size-full" />
          </motion.span>
        );
      })}
    </span>
  );
}

export function PostActions({ post, detail = false, comments }: Props) {
  const postId = post.id;
  const reduce = useReducedMotion();
  const [liked, setLikedState] = useState(post.liked_by_me);
  const [count, setCount] = useState(post.like_count);
  const [pop, setPop] = useState(0);
  const [copied, setCopied] = useState(false);

  const [reposted, setReposted] = useState(post.reposted_by_me);
  const [reposts, setReposts] = useState(post.repost_count);
  const [spin, setSpin] = useState(0);
  const [repostStatus, setRepostStatus] = useState("");
  const [repostPending, startRepost] = useTransition();
  const { open: menuOpen, toggle: toggleMenu, close: closeMenu, menuId, rootRef, triggerRef, menuRef } = useMenu();

  const [quoting, setQuoting] = useState(false);
  const [quote, setQuote] = useState("");
  const [quotePending, startQuote] = useTransition();
  const [quoteResult, setQuoteResult] = useState<{ id: string } | "failed" | null>(null);
  const quoteId = useId();

  async function toggleLike() {
    const next = !liked;
    // Optimistic update, rolled back if the server call fails.
    setLikedState(next);
    setCount((c) => c + (next ? 1 : -1));
    if (next) setPop((n) => n + 1);
    try {
      await setLiked(postId, next);
    } catch {
      setLikedState(!next);
      setCount((c) => c + (next ? -1 : 1));
    }
  }

  function toggleRepost(next: boolean) {
    closeMenu(true);
    setRepostStatus("");
    setReposted(next);
    setReposts((c) => Math.max(0, c + (next ? 1 : -1)));
    startRepost(async () => {
      try {
        if (next) await repost(postId);
        else await undoRepost(postId);
        setSpin((n) => n + 1);
        setRepostStatus(next ? "Reposted" : "Repost removed");
      } catch {
        setReposted(!next);
        setReposts((c) => Math.max(0, c + (next ? -1 : 1)));
        setRepostStatus(next ? "Couldn’t repost" : "Couldn’t undo the repost");
      }
    });
  }

  function openQuote() {
    closeMenu();
    setQuoting(true);
    setQuoteResult(null);
  }

  function submitQuote(e: React.FormEvent) {
    e.preventDefault();
    if (!quote.trim() || quotePending) return;
    startQuote(async () => {
      try {
        const id = await quotePost(postId, quote);
        setQuote("");
        setQuoting(false);
        setQuoteResult({ id });
        setReposts((c) => c + 1);
        setSpin((n) => n + 1);
      } catch {
        setQuoteResult("failed");
      }
    });
  }

  async function share() {
    const url = `${window.location.origin}/post/${postId}`;
    try {
      if (navigator.share) await navigator.share({ url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }
    } catch {
      /* user closed the share sheet */
    }
  }

  const commentCount = comments?.count ?? post.comment_count;
  const commentLabel = plural(commentCount, "comment", "comments");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleLike}
          aria-pressed={liked}
          aria-label={`Like, ${plural(count, "like", "likes")}`}
          className={`nb-btn relative px-3 py-1.5 text-xs ${liked ? "nb-btn-ink" : ""}`}
        >
          <span className="relative inline-flex">
            <motion.span
              key={pop}
              className="inline-flex"
              initial={pop ? { scale: 0.6 } : false}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 520, damping: 12 }}
            >
              <HeartIcon filled={liked} className="size-[18px]" />
            </motion.span>
            {!reduce && <AnimatePresence>{liked && pop > 0 && <Burst key={pop} id={pop} />}</AnimatePresence>}
          </span>
          <span aria-hidden>{count.toLocaleString()}</span>
        </button>

        {detail ? (
          <a href="#comments" aria-label={commentLabel} className="nb-btn px-3 py-1.5 text-xs">
            <CommentIcon className="size-[18px]" />
            <span aria-hidden>{commentCount.toLocaleString()}</span>
          </a>
        ) : comments ? (
          <button
            type="button"
            onClick={comments.onToggle}
            aria-expanded={comments.open}
            aria-controls={comments.panelId}
            aria-label={`Comments, ${commentLabel}`}
            className={`nb-btn px-3 py-1.5 text-xs ${comments.open ? "nb-btn-ink" : ""}`}
          >
            <CommentIcon className="size-[18px]" />
            <span aria-hidden>{commentCount.toLocaleString()}</span>
          </button>
        ) : (
          <Link href={`/post/${postId}#comments`} aria-label={commentLabel} className="nb-btn px-3 py-1.5 text-xs">
            <CommentIcon className="size-[18px]" />
            <span aria-hidden>{commentCount.toLocaleString()}</span>
          </Link>
        )}

        <div ref={rootRef} className="relative">
          <button
            type="button"
            ref={triggerRef}
            onClick={toggleMenu}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? menuId : undefined}
            disabled={repostPending}
            aria-label={`Repost, ${plural(reposts, "repost", "reposts")}${reposted ? ", reposted by you" : ""}`}
            className={`nb-btn px-3 py-1.5 text-xs ${reposted ? "nb-btn-ink" : ""}`}
          >
            <motion.span
              className="inline-flex"
              animate={{ rotate: spin * 360 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <RepostIcon className="size-[18px]" />
            </motion.span>
            <span aria-hidden>{reposts.toLocaleString()}</span>
          </button>
          {menuOpen && (
            <div ref={menuRef} id={menuId} role="menu" aria-label="Repost options" className={`${menuPanel} left-0 top-full`}>
              {reposted ? (
                <button type="button" role="menuitem" onClick={() => toggleRepost(false)} className={menuItem}>
                  <RepostIcon className="size-4" /> Undo repost
                </button>
              ) : (
                <button type="button" role="menuitem" onClick={() => toggleRepost(true)} className={menuItem}>
                  <RepostIcon className="size-4" /> Repost
                </button>
              )}
              <button type="button" role="menuitem" onClick={openQuote} className={menuItem}>
                <QuoteIcon className="size-4" /> Quote
              </button>
            </div>
          )}
        </div>

        <button type="button" onClick={share} className="nb-btn ml-auto size-9 sm:w-auto sm:px-3">
          <ShareIcon className="size-[18px]" />
          {/* text is visible from sm up; on phones it stays readable by screen readers */}
          <span aria-live="polite" className="sr-only text-xs sm:not-sr-only">
            {copied ? "Link copied" : "Share"}
          </span>
        </button>
      </div>

      <p aria-live="polite" className="nb-caption px-1 font-bold empty:hidden">
        {repostStatus && (repostStatus.startsWith("Couldn") ? `✕ ${repostStatus}` : `✓ ${repostStatus}`)}
        {quoteResult && quoteResult !== "failed" && (
          <>
            ✓ Quote posted.{" "}
            <Link href={`/post/${quoteResult.id}`} className="underline underline-offset-2">
              View
            </Link>
          </>
        )}
      </p>

      <AnimatePresence initial={false}>
        {quoting && (
          <motion.form
            key="quote"
            onSubmit={submitQuote}
            aria-label="Quote this post"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="flex flex-col gap-2 border-[length:var(--stroke)] border-ink bg-grey-50 p-3"
          >
            <label htmlFor={quoteId} className="nb-caption flex items-center gap-1.5 font-bold">
              <QuoteIcon className="size-3.5" /> Quote with your thoughts
            </label>
            <textarea
              id={quoteId}
              autoFocus
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setQuoting(false);
              }}
              rows={3}
              maxLength={2000}
              placeholder="Add a comment to your repost…"
              className="resize-none border-[length:var(--stroke)] border-ink bg-card px-3 py-2 text-sm placeholder:text-muted focus:shadow-[var(--shadow-sm)] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-end gap-2">
              {quoteResult === "failed" && (
                <span role="alert" className="nb-tag mr-auto border-dashed">
                  Couldn’t post. Try again
                </span>
              )}
              <button type="button" onClick={() => setQuoting(false)} disabled={quotePending} className="nb-btn px-3.5 py-1 text-xs">
                Cancel
              </button>
              <button type="submit" disabled={!quote.trim() || quotePending} className="nb-btn nb-btn-primary px-4 py-1 text-xs">
                {quotePending ? (
                  <>
                    <Asterisk className="nb-spin size-3.5" /> Posting…
                  </>
                ) : (
                  "Post quote"
                )}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
