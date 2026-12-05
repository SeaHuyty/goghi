"use client";

import Link from "next/link";
import { useState } from "react";
import { setLiked } from "@/lib/api/actions";
import { CommentIcon, HeartIcon, ShareIcon } from "@/components/ui/Icons";

type Props = {
  postId: string;
  initialLiked: boolean;
  initialCount: number;
  commentCount: number;
  /** On the post page the comment button jumps to the comments below instead of opening the page. */
  detail?: boolean;
};

const plural = (n: number, one: string, many: string) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

export function PostActions({ postId, initialLiked, initialCount, commentCount, detail = false }: Props) {
  const [liked, setLikedState] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [pop, setPop] = useState(0);
  const [copied, setCopied] = useState(false);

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

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={toggleLike}
        aria-pressed={liked}
        className={`nb-btn px-3 py-1.5 text-xs ${liked ? "nb-btn-ink" : ""}`}
      >
        <HeartIcon key={pop} filled={liked} className={`size-[18px] ${pop ? "nb-pop" : ""}`} />
        <span className="sr-only">Like, </span>
        <span>{plural(count, "like", "likes")}</span>
      </button>

      {detail ? (
        <a href="#comments" className="nb-btn px-3 py-1.5 text-xs">
          <CommentIcon className="size-[18px]" />
          <span>{plural(commentCount, "comment", "comments")}</span>
        </a>
      ) : (
        <Link href={`/post/${postId}#comments`} className="nb-btn px-3 py-1.5 text-xs">
          <CommentIcon className="size-[18px]" />
          <span>{plural(commentCount, "comment", "comments")}</span>
        </Link>
      )}

      <button type="button" onClick={share} className="nb-btn ml-auto size-9 sm:w-auto sm:px-3">
        <ShareIcon className="size-[18px]" />
        {/* text is visible from sm up; on phones it stays readable by screen readers */}
        <span aria-live="polite" className="sr-only text-xs sm:not-sr-only">
          {copied ? "Link copied" : "Share"}
        </span>
      </button>
    </div>
  );
}
