import { connection } from "next/server";
import { listPosts } from "@/lib/api/posts";
import { getUser } from "@/lib/api/users";
import { FALLBACK_TICKER, TickerTape, type TickerItem } from "./TickerTape";

// The post-service now also returns these; lib/types.ts may not list them yet.
type TickerPost = {
  caption: string;
  user_id: string;
  images: unknown[] | null;
  music_url?: string | null;
  repost_of?: string | null;
};

const MAX_ITEMS = 12;
const TIMEOUT_MS = 4000;

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS)),
  ]);
}

function shorten(s: string, max = 38) {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > max ? `${one.slice(0, max - 1).trimEnd()}…` : one;
}

function describe(post: TickerPost, name: string): TickerItem {
  const who = `@${name}`;
  if (post.repost_of) return { icon: "⟳", text: `${who} reposted` };
  if (post.music_url) return { icon: "♫", text: `${who} shared a song` };
  if (post.caption.trim()) return { icon: "★", text: `${who} posted “${shorten(post.caption)}”` };
  if (post.images?.length) return { icon: "★", text: `${who} posted a photo` };
  return { icon: "★", text: `${who} posted` };
}

async function loadItems(): Promise<TickerItem[]> {
  const posts = ((await withTimeout(listPosts(0))) as TickerPost[]).slice(0, MAX_ITEMS);
  const ids = [...new Set(posts.map((p) => p.user_id))];
  const users = await withTimeout(Promise.all(ids.map((id) => getUser(id).catch(() => null))));
  const firstName = new Map(ids.map((id, i) => [id, users[i]?.name.trim().split(/\s+/)[0] ?? null]));
  return posts.flatMap((p) => {
    const name = firstName.get(p.user_id);
    return name ? [describe(p, name)] : [];
  });
}

/** Ticker built from the latest real posts. Falls back to static copy if the backend is down. */
export async function Ticker() {
  await connection();
  let items: TickerItem[] = FALLBACK_TICKER;
  try {
    const real = await loadItems();
    if (real.length) items = real;
  } catch {
    // backend asleep or unreachable: keep the static tape
  }
  return <TickerTape items={items} />;
}
