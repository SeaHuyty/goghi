"use client";

import { useState } from "react";
import type { CommentWithAuthor } from "@/lib/types";
import { loadReplies } from "@/lib/api/actions";
import { CommentForm, type ReplyTarget } from "./CommentForm";
import { CommentList, type ThreadState } from "./CommentList";

/**
 * Comments with their reply threads and the form. Used on the post page and in a feed card's
 * inline panel. New top-level comments show at once (and aren't doubled when the page refreshes).
 */
export function CommentsSection({
  postId,
  comments: initial,
  autoFocus = false,
  compact = false,
  onPosted: notify,
}: {
  postId: string;
  comments: CommentWithAuthor[];
  /** Focus the comment input on mount. */
  autoFocus?: boolean;
  /** Inline panel on a feed card: smaller empty state. */
  compact?: boolean;
  /** Called after the viewer posted a comment or reply. */
  onPosted?: (comment: CommentWithAuthor) => void;
}) {
  const [added, setAdded] = useState<CommentWithAuthor[]>([]);
  const comments = [...initial, ...added.filter((a) => !initial.some((c) => c.id === a.id))];
  const [threads, setThreads] = useState<ThreadState>({ replies: {}, open: new Set(), loading: new Set() });
  const [replyTo, setReplyTo] = useState<(ReplyTarget & { nonce: number }) | null>(null);

  const withSet = (set: Set<string>, id: string, on: boolean) => {
    const next = new Set(set);
    if (on) next.add(id);
    else next.delete(id);
    return next;
  };

  async function fetchAndOpen(parentId: string) {
    setThreads((t) => ({ ...t, loading: withSet(t.loading, parentId, true) }));
    try {
      const replies = await loadReplies(parentId);
      setThreads((t) => ({
        replies: { ...t.replies, [parentId]: replies },
        open: withSet(t.open, parentId, true),
        loading: withSet(t.loading, parentId, false),
      }));
    } catch {
      setThreads((t) => ({ ...t, loading: withSet(t.loading, parentId, false) }));
    }
  }

  function onToggleReplies(parentId: string) {
    if (threads.open.has(parentId)) {
      setThreads((t) => ({ ...t, open: withSet(t.open, parentId, false) }));
    } else if (threads.replies[parentId]) {
      setThreads((t) => ({ ...t, open: withSet(t.open, parentId, true) }));
    } else {
      fetchAndOpen(parentId);
    }
  }

  function onPosted(comment: CommentWithAuthor) {
    setReplyTo(null);
    notify?.(comment);
    const parentId = comment.parent_id;
    if (!parentId) {
      setAdded((list) => [...list, comment]);
      return;
    }
    if (threads.replies[parentId]) {
      setThreads((t) => ({
        ...t,
        replies: { ...t.replies, [parentId]: [...(t.replies[parentId] ?? []), comment] },
        open: withSet(t.open, parentId, true),
      }));
    } else {
      fetchAndOpen(parentId);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <CommentList
        comments={comments}
        compactEmpty={compact}
        threads={threads}
        onToggleReplies={onToggleReplies}
        onReply={(parentId, to) => setReplyTo({ parentId, name: to.author.name, nonce: Date.now() })}
      />
      <CommentForm
        key={replyTo ? replyTo.nonce : "new"}
        postId={postId}
        autoFocus={autoFocus}
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
        onPosted={onPosted}
      />
    </div>
  );
}
