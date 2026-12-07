"use client";

import "./feed.css";
import { useEffect, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { FeedPost } from "@/lib/types";
import { loadMoreFeed } from "@/lib/api/actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { Starburst } from "@/components/ui/shapes";
import { PostCard } from "./PostCard";
import { usePendingPosts, usePostFlight } from "./PostFlight";
import { PendingPostCard } from "./PendingPostCard";

export function Feed({ posts: initial, pageSize, viewerId }: { posts: FeedPost[]; pageSize: number; viewerId: string }) {
  const [posts, setPosts] = useState(initial);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(initial.length >= pageSize);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const flight = usePostFlight();
  const pendingPosts = usePendingPosts();

  // A post the viewer just made goes straight to the top, without waiting for a reload.
  useEffect(
    () => flight?.subscribe((post) => setPosts((list) => (list.some((p) => p.id === post.id) ? list : [post, ...list]))),
    [flight],
  );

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

  if (posts.length === 0 && pendingPosts.length === 0) {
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
      {/* posts on their way: they drop in on top and fold away when the real post arrives */}
      <AnimatePresence initial={false}>
        {pendingPosts.map((p) => (
          <motion.div
            key={`pending-${p.id}`}
            initial={{ opacity: 0, height: 0, y: -12 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
          >
            <PendingPostCard post={p} />
          </motion.div>
        ))}
      </AnimatePresence>
      {posts.map((post, i) => (
        // Cards rise in and settle as they scroll into view (only the transform-free fade with reduced motion).
        <motion.div
          key={post.id}
          id={`post-${post.id}`}
          className="scroll-mt-28"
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
