import "server-only";
import { cacheLife } from "next/cache";
import type { MusicHit } from "../types";
import { deezerPreviewPath, getJson, type DeezerTrack } from "./music-meta";

/**
 * The composer's song search: Apple Music (iTunes Search API) and Deezer, both free and key-less,
 * both with 30-second previews. Songs that can be played in the feed come first.
 * An empty query lists what's popular right now.
 */

const LIMIT = 20;
const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s*[([].*?[)\]]\s*/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

type ItunesSong = {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackViewUrl?: string;
  kind?: string;
};

const bigArt = (url: string | null) => url?.replace(/\/\d+x\d+(bb)?(\.\w+)$/, "/300x300$1$2") ?? null;

function fromItunes(r: ItunesSong): MusicHit | null {
  const title = text(r.trackName);
  const url = text(r.trackViewUrl);
  if (!title || !url || !r.trackId) return null;
  return {
    key: `apple:${r.trackId}`,
    title,
    artist: text(r.artistName),
    artwork: bigArt(text(r.artworkUrl100)),
    preview: text(r.previewUrl),
    // drop the tracking query (uo=4) but keep ?i=<song id>
    url: url.replace(/([?&])uo=\d+&?/, "$1").replace(/[?&]$/, ""),
    provider: "apple",
  };
}

function fromDeezer(d: DeezerTrack): MusicHit | null {
  const title = text(d.title);
  if (!title || !d.id) return null;
  return {
    key: `deezer:${d.id}`,
    title,
    artist: text(d.artist?.name),
    artwork: text(d.album?.cover_big) ?? text(d.album?.cover_xl),
    // Deezer signs preview files for minutes only: play them through our re-signing route
    preview: text(d.preview) ? deezerPreviewPath(d.id) : null,
    url: `https://www.deezer.com/track/${d.id}`,
    provider: "deezer",
  };
}

const compact = <T,>(list: (T | null)[]) => list.filter((x): x is T => x !== null);

async function searchItunes(q: string): Promise<MusicHit[]> {
  const data = await getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=${LIMIT}`);
  return compact(((data?.results as ItunesSong[] | undefined) ?? []).map(fromItunes));
}

async function searchDeezer(q: string): Promise<MusicHit[]> {
  const data = await getJson(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=${LIMIT}`);
  return compact(((data?.data as DeezerTrack[] | undefined) ?? []).map(fromDeezer));
}

type RssEntry = {
  "im:name"?: { label?: string };
  "im:artist"?: { label?: string };
  "im:image"?: { label?: string }[];
  id?: { attributes?: { "im:id"?: string } };
  link?: { attributes?: { href?: string; rel?: string; "im:assetType"?: string } }[];
};

/** Apple's top songs feed already carries each song's link and preview. */
async function topItunes(): Promise<MusicHit[]> {
  const data = await getJson(`https://itunes.apple.com/us/rss/topsongs/limit=${LIMIT}/json`);
  const entries = ((data?.feed as { entry?: RssEntry[] } | undefined)?.entry ?? []) as RssEntry[];
  return compact(
    entries.map((e) => {
      const id = e.id?.attributes?.["im:id"];
      const title = text(e["im:name"]?.label);
      const links = e.link ?? [];
      const url = text(links.find((l) => l.attributes?.rel === "alternate")?.attributes?.href);
      if (!id || !title || !url) return null;
      return {
        key: `apple:${id}`,
        title,
        artist: text(e["im:artist"]?.label),
        artwork: bigArt(text(e["im:image"]?.at(-1)?.label)),
        preview: text(links.find((l) => l.attributes?.["im:assetType"] === "preview")?.attributes?.href),
        url: url.replace(/([?&])uo=\d+&?/, "$1").replace(/[?&]$/, ""),
        provider: "apple" as const,
      };
    }),
  );
}

async function topDeezer(): Promise<MusicHit[]> {
  const data = await getJson(`https://api.deezer.com/chart/0/tracks?limit=${LIMIT}`);
  return compact(((data?.data as DeezerTrack[] | undefined) ?? []).map(fromDeezer));
}

const KNOCKOFF = /\b(karaoke|instrumental|tribute|cover|lullaby|8 ?bit|made famous|in the style of|sped up|slowed)\b/i;

/**
 * How well a hit answers the query: the song's own title and artist both appearing in what was typed
 * beats an upload that merely puts the whole query in its title ("About You The 1975" by a cover channel).
 */
function relevance(hit: MusicHit, query: string): number {
  const q = ` ${norm(query)} `;
  const title = norm(hit.title);
  const artist = norm(hit.artist ?? "");
  let s = 0;
  if (title && q.includes(` ${title} `)) s += 2;
  if (artist && q.includes(` ${artist} `)) s += 3;
  if (KNOCKOFF.test(`${hit.title} ${hit.artist ?? ""}`) && !KNOCKOFF.test(query)) s -= 3;
  return s;
}

/**
 * Alternate the two lists (each keeps its own relevance order), drop repeats of the same song, then:
 * playable songs first, best matches for the query first within each group.
 */
function merge(a: MusicHit[], b: MusicHit[], query = ""): MusicHit[] {
  const mixed: MusicHit[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i]) mixed.push(a[i]);
    if (b[i]) mixed.push(b[i]);
  }
  const seen = new Set<string>();
  const unique = mixed.filter((h) => {
    const id = `${norm(h.title)}|${norm(h.artist ?? "")}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  const ranked = unique
    .map((hit, i) => ({ hit, i, score: (hit.preview ? 100 : 0) + (query ? relevance(hit, query) : 0) }))
    .sort((x, y) => y.score - x.score || x.i - y.i);
  return ranked.map((r) => r.hit);
}

/** Popular songs; refreshed every few hours. */
export async function popularMusic(): Promise<MusicHit[]> {
  "use cache";
  cacheLife("hours");
  const [apple, deezer] = await Promise.all([topItunes(), topDeezer()]);
  return merge(apple, deezer);
}

export async function searchMusic(query: string): Promise<MusicHit[]> {
  const q = query.trim().slice(0, 100);
  if (!q) return [];
  const [apple, deezer] = await Promise.all([searchItunes(q), searchDeezer(q)]);
  return merge(apple, deezer, q).slice(0, 30);
}
