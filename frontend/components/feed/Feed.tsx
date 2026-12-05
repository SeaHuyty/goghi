"use client";

import { useState, useTransition } from "react";
import type { FeedPost } from "@/lib/types";
import { loadMoreFeed } from "@/lib/api/actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { PostCard } from "./PostCard";

export function Feed({ posts: initial, pageSize }: { posts: FeedPost[]; pageSize: number }) {
  const [posts, setPosts] = useState(initial);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(initial.length >= pageSize);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function loadMore() {
    setFailed(false);
    startTransition(async () => {
      try {
        const next = await loadMoreFeed(page + 1);
        const seen = new Set(posts.map((p) => p.id));
        setPosts((p) => [...p, ...next.filter((n) => !seen.has(n.id))]);
        setPage((n) => n + 1);
        setHasMore(next.length >= pageSize);
      } catch {
        setFailed(true);
      }
    });
  }

  if (posts.length === 0) {
    return (
      <div className="nb-card">
        <EmptyState doodle="unboxing" title="Nothing here yet">
          Follow people or share your first post to fill up your feed.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}

      {hasMore ? (
        <button type="button" onClick={loadMore} disabled={pending} className="nb-btn nb-btn-primary mx-auto px-6 py-2.5">
          {pending ? "Loading…" : failed ? "Couldn’t load. Try again" : "Load more"}
        </button>
      ) : (
        <p className="text-center font-mono text-xs uppercase tracking-widest text-muted">— you’re all caught up —</p>
      )}
    </div>
  );
}
