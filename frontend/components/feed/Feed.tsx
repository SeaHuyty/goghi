"use client";

import "./feed.css";
import { useState, useTransition } from "react";
import { motion } from "motion/react";
import type { FeedPost } from "@/lib/types";
import { loadMoreFeed } from "@/lib/api/actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { Starburst } from "@/components/ui/shapes";
import { PostCard } from "./PostCard";

export function Feed({ posts: initial, pageSize, viewerId }: { posts: FeedPost[]; pageSize: number; viewerId: string }) {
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
        <EmptyState
          doodle="unboxing"
          title="Nothing here yet"
          action={
            <a href="#compose" className="nb-btn nb-btn-primary mt-1 px-5 py-2 text-xs">
              Write the first post
            </a>
          }
        >
          Share your first post to get the feed going.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {posts.map((post, i) => (
        // Cards rise in and settle as they scroll into view (only the transform-free fade with reduced motion).
        <motion.div
          key={post.id}
          initial={{ opacity: 0, y: 36, rotate: i % 2 ? 1.2 : -1.2 }}
          whileInView={{ opacity: 1, y: 0, rotate: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ type: "spring", stiffness: 140, damping: 18, delay: (i % 3) * 0.06 }}
        >
          <PostCard
            post={post}
            viewerId={viewerId}
            onDeleted={(id) => setPosts((list) => list.filter((p) => p.id !== id && p.original?.id !== id))}
          />
        </motion.div>
      ))}

      {hasMore ? (
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={loadMore}
            disabled={pending}
            aria-busy={pending}
            className="nb-btn nb-btn-primary feed-stripes px-6 py-2.5 text-xs"
          >
            {pending ? "Loading…" : failed ? "Try again" : "Load more posts"}
          </button>
          <p aria-live="polite" className="text-xs font-bold empty:hidden">
            {failed ? "✕ Couldn’t load more posts." : ""}
          </p>
        </div>
      ) : (
        <p className="nb-caption flex items-center gap-3 font-bold text-muted">
          <span className="h-[3px] flex-1 bg-ink" aria-hidden />
          <Starburst points={4} inner={9} className="size-4 text-ink" />
          You’re all caught up
          <Starburst points={4} inner={9} className="size-4 text-ink" />
          <span className="h-[3px] flex-1 bg-ink" aria-hidden />
        </p>
      )}
    </div>
  );
}
