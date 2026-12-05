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
};

export function PostActions({ postId, initialLiked, initialCount, commentCount }: Props) {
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
        aria-label={liked ? "Unlike" : "Like"}
        className={`nb-btn px-3 py-1.5 text-sm ${liked ? "nb-btn-pink" : ""}`}
      >
        <HeartIcon key={pop} filled={liked} className={`size-5 ${pop ? "nb-pop" : ""}`} />
        <span className="font-mono">{count.toLocaleString()}</span>
      </button>

      <Link href={`/post/${postId}`} aria-label={`${commentCount} comments`} className="nb-btn px-3 py-1.5 text-sm">
        <CommentIcon />
        <span className="font-mono">{commentCount.toLocaleString()}</span>
      </Link>

      <button type="button" onClick={share} aria-label="Share post" className="nb-btn ml-auto px-3 py-1.5 text-sm">
        <ShareIcon />
        <span aria-live="polite" className="hidden sm:inline">{copied ? "Copied!" : "Share"}</span>
      </button>
    </div>
  );
}
