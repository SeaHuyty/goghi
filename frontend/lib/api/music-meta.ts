import "server-only";
import { cacheLife } from "next/cache";
import type { MusicMeta } from "../types";
import { parseMusicUrl } from "../music";

const OEMBED: Partial<Record<string, (url: string) => string>> = {
  spotify: (url) => `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`,
  soundcloud: (url) => `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(url)}`,
  youtube: (url) => `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
  // Apple Music has no public oEmbed endpoint: the sleeve falls back to the post photo or a pattern.
};

const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/**
 * Title, cover and artist of a music link from the provider's free oEmbed endpoint.
 * Cached for days per link (a failure only for minutes, so a slow provider is retried);
 * never throws: null when the provider is slow, down or doesn't know the link.
 */
export async function getMusicMeta(url: string): Promise<MusicMeta | null> {
  "use cache";
  const meta = await fetchMeta(url);
  if (meta) cacheLife("days");
  else cacheLife("minutes");
  return meta;
}

async function fetchMeta(url: string): Promise<MusicMeta | null> {
  const embed = parseMusicUrl(url);
  const endpoint = embed && OEMBED[embed.provider];
  if (!endpoint) return null;

  try {
    const res = await fetch(endpoint(url), { signal: AbortSignal.timeout(3000), headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, unknown>;
    const title = text(data.title);
    if (!title) return null;
    return { title, thumbnail_url: text(data.thumbnail_url), author_name: text(data.author_name) };
  } catch {
    return null;
  }
}
