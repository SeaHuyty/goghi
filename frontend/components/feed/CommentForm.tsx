"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { CommentWithAuthor } from "@/lib/types";
import { addComment } from "@/lib/api/actions";

export type ReplyTarget = { parentId: string; name: string };

export function CommentForm({
  postId,
  replyTo,
  onCancelReply,
  onPosted,
}: {
  postId: string;
  replyTo?: ReplyTarget | null;
  onCancelReply?: () => void;
  onPosted?: (comment: CommentWithAuthor) => void;
}) {
  const [text, setText] = useState(replyTo ? `@${replyTo.name.split(" ")[0]} ` : "");
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  // Shown when the form lives on a feed card, where the new comment itself is not visible.
  const [posted, setPosted] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || pending) return;

    startTransition(async () => {
      try {
        const comment = await addComment(postId, text, replyTo?.parentId);
        setText("");
        setFailed(false);
        if (onPosted) onPosted(comment);
        else setPosted(true);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      {replyTo && (
        <div className="flex items-center gap-2 px-1 text-xs">
          <span className="nb-tag">Reply</span>
          <span className="truncate text-muted">
            to <span className="font-bold text-ink">{replyTo.name}</span>
          </span>
          <button type="button" onClick={onCancelReply} className="ml-auto font-mono font-bold uppercase underline underline-offset-2">
            Cancel
          </button>
        </div>
      )}
      <form onSubmit={onSubmit} className="nb-input flex items-center gap-2 py-1 pl-3.5 pr-1">
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setPosted(false);
          }}
          placeholder={replyTo ? `Reply to ${replyTo.name}…` : "Write a comment…"}
          aria-label={replyTo ? `Reply to ${replyTo.name}` : "Write a comment"}
          maxLength={2000}
          autoFocus={!!replyTo}
          onFocus={(e) => {
            // Put the cursor after the "@name " prefill.
            const end = e.currentTarget.value.length;
            e.currentTarget.setSelectionRange(end, end);
          }}
          className="h-10 min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted focus:outline-none focus-visible:outline-none"
        />
        <button
          type="submit"
          disabled={!text.trim() || pending}
          className="nb-btn nb-btn-primary px-3.5 py-1 text-xs"
        >
          {pending ? "…" : replyTo ? "Reply" : "Post"}
        </button>
      </form>
      <p aria-live="polite" className="px-1 text-xs empty:hidden">
        {failed ? (
          <span className="font-bold">✕ Couldn’t post your comment. Try again.</span>
        ) : posted ? (
          <>
            <span className="font-bold">✓ Comment posted.</span>{" "}
            <Link href={`/post/${postId}#comments`} className="font-mono font-bold uppercase underline underline-offset-2">
              View comments
            </Link>
          </>
        ) : null}
      </p>
    </div>
  );
}
