import type { FeedPostBase } from "@/lib/types";

/**
 * A repost with no words, photos or music of its own: cards show the original instead.
 * Plain module (no "use client"), so server pages can call it too.
 */
export const isPlainRepost = (p: Pick<FeedPostBase, "repost_of" | "caption" | "images" | "music_url">) =>
  !!p.repost_of && !p.caption && p.images.length === 0 && !p.music_url;
