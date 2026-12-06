"use client";

import { useState } from "react";
import type { FeedPost } from "@/lib/types";
import { PostCard } from "@/components/feed/PostCard";
import { LayersIcon } from "@/components/ui/Icons";
import { PostGrid } from "./PostGrid";

type View = "grid" | "list";

/** The profile's posts as a photo grid, or as full post cards (likes, reposts, comments). */
export function ProfilePosts({ posts, viewerId, ownerName }: { posts: FeedPost[]; viewerId: string; ownerName?: string }) {
  const [view, setView] = useState<View>("grid");

  return (
    <section aria-labelledby="profile-posts">
      <div className="mb-3 flex items-center gap-3">
        <h2 id="profile-posts" className="flex items-center gap-3 text-lg">
          Posts
          <span className="nb-tag text-muted">{posts.length}</span>
        </h2>
        <span className="h-[3px] flex-1 bg-ink" aria-hidden />
        {posts.length > 0 && (
          <div role="group" aria-label="Show posts as" className="flex gap-1.5">
            {(["grid", "list"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={`nb-btn px-3 py-1 text-[11px] ${view === v ? "nb-btn-ink" : ""}`}
              >
                {v === "grid" ? <LayersIcon className="size-3.5" /> : <span aria-hidden>≡</span>}
                {v === "grid" ? "Grid" : "Cards"}
              </button>
            ))}
          </div>
        )}
      </div>

      {view === "grid" || posts.length === 0 ? (
        <PostGrid posts={posts} ownerName={ownerName} />
      ) : (
        <div className="mx-auto flex max-w-xl flex-col gap-6">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} viewerId={viewerId} />
          ))}
        </div>
      )}
    </section>
  );
}
