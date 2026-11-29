"use client";

import { useState } from "react";
import type { CommentWithAuthor } from "@/lib/types";
import { loadReplies } from "@/lib/api/actions";
import { CommentForm, type ReplyTarget } from "./CommentForm";
import { CommentList, type ThreadState } from "./CommentList";

export function CommentsSection({ postId, comments }: { postId: string; comments: CommentWithAuthor[] }) {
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
    const parentId = comment.parent_id;
    if (!parentId) return;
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
        threads={threads}
        onToggleReplies={onToggleReplies}
        onReply={(parentId, to) => setReplyTo({ parentId, name: to.author.name, nonce: Date.now() })}
      />
      <CommentForm
        key={replyTo ? replyTo.nonce : "new"}
        postId={postId}
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
        onPosted={onPosted}
      />
    </div>
  );
}
