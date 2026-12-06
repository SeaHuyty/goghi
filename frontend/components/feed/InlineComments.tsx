"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CommentWithAuthor } from "@/lib/types";
import { loadLatestComments } from "@/lib/api/comment-actions";
import { CommentsSection } from "./CommentsSection";

type State = { status: "loading" } | { status: "failed" } | { status: "ready"; comments: CommentWithAuthor[] };

/**
 * A feed card's comment panel, opened from the comment button: the latest comments (with photos
 * and replies) and the form, plus a link to all of them on the post page.
 */
export function InlineComments({
  postId,
  count,
  autoFocus,
  onPosted,
}: {
  postId: string;
  count: number;
  autoFocus: boolean;
  onPosted: (comment: CommentWithAuthor) => void;
}) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    loadLatestComments(postId)
      .then((comments) => alive && setState({ status: "ready", comments }))
      .catch(() => alive && setState({ status: "failed" }));
    return () => {
      alive = false;
    };
  }, [postId, attempt]);

  if (state.status === "loading") {
    return (
      <div role="status" className="flex flex-col gap-3" aria-label="Loading comments">
        {[0, 1].map((i) => (
          <div key={i} className="flex items-start gap-3">
            <span className="nb-skeleton size-9 shrink-0 rounded-full" />
            <span className={`nb-skeleton h-12 ${i ? "w-1/2" : "w-3/4"}`} />
          </div>
        ))}
      </div>
    );
  }

  if (state.status === "failed") {
    return (
      <p role="alert" className="flex flex-wrap items-center gap-3 text-xs font-bold">
        ✕ Couldn’t load the comments.
        <button
          type="button"
          onClick={() => {
            setState({ status: "loading" });
            setAttempt((n) => n + 1);
          }}
          className="nb-btn px-3 py-1 text-xs"
        >
          Try again
        </button>
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {count > 0 && (
        <Link
          href={`/post/${postId}#comments`}
          className="nb-caption w-fit font-bold underline decoration-2 underline-offset-4 hover:no-underline"
        >
          View all {count.toLocaleString()} comments →
        </Link>
      )}
      <CommentsSection postId={postId} comments={state.comments} autoFocus={autoFocus} onPosted={onPosted} compact />
    </div>
  );
}
