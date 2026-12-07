"use server";

import type { CommentWithAuthor, MusicHit, MusicMeta } from "../types";
import { parseMusicUrl } from "../music";
import { getComments } from "./feed";
import { getMusicMeta } from "./music-meta";
import { popularMusic, searchMusic } from "./music-search";

/** post-service returns this many top-level comments per page, oldest first. */
const COMMENT_PAGE_SIZE = 50;
const MAX_PAGES = 5;

/**
 * The latest top-level comments of a post (oldest → newest), for the inline panel on a feed card.
 * Pages through post-service's oldest-first list to reach the newest ones.
 */
export async function loadLatestComments(postId: string, limit = 3): Promise<CommentWithAuthor[]> {
  let last: CommentWithAuthor[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const batch = await getComments(postId, page);
    if (batch.length) last = [...last, ...batch].slice(-limit);
    if (batch.length < COMMENT_PAGE_SIZE) break;
  }
  return last;
}

/** Song details for the Composer's music preview; null for unsupported links or unknown songs. */
/** Composer music picker: popular songs for an empty query, else Apple Music + Deezer results. */
export async function findMusic(query: string): Promise<MusicHit[]> {
  return query.trim() ? searchMusic(query) : popularMusic();
}

export async function previewMusic(url: string): Promise<MusicMeta | null> {
  const clean = url.trim();
  if (!parseMusicUrl(clean)) return null;
  return getMusicMeta(clean);
}
