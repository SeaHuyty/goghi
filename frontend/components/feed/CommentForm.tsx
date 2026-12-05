"use client";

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

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || pending) return;

    startTransition(async () => {
      try {
        const comment = await addComment(postId, text, replyTo?.parentId);
        setText("");
        setFailed(false);
        onPosted?.(comment);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      {replyTo && (
        <div className="flex items-center gap-2 px-4 text-xs text-muted">
          <span className="truncate">
            Replying to <span className="font-bold text-foreground">{replyTo.name}</span>
          </span>
          <button type="button" onClick={onCancelReply} className="font-bold underline hover:text-foreground">
            Cancel
          </button>
        </div>
      )}
      <form onSubmit={onSubmit} className="nb-input flex items-center gap-2 py-1 pl-3.5 pr-1">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={failed ? "Couldn’t post. Try again…" : replyTo ? `Reply to ${replyTo.name}…` : "Write a comment…"}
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
          className="nb-btn nb-btn-primary px-3.5 py-1 text-sm"
        >
          {pending ? "…" : replyTo ? "Reply" : "Post"}
        </button>
      </form>
    </div>
  );
}
