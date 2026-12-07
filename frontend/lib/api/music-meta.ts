import "server-only";
import { cacheLife } from "next/cache";
import type { MusicMeta } from "../types";
import { deezerTrackId, parseMusicUrl, type MusicProvider } from "../music";

/**
 * Resolves a post's music link to title, artist, cover and a 30-second preview.
 *
 * Previews come from Apple's free iTunes Search API (no key, meant for previews):
 * - Apple Music links are looked up by track id.
 * - Spotify, YouTube and SoundCloud links: title/artist from the provider's oEmbed endpoint
 *   (plus the Spotify embed page for the artist), then the best iTunes search match.
 * - Deezer links: Deezer's own API (title, artist, cover, preview).
 * When iTunes has no match, Deezer's catalogue is searched for a preview as well.
 * Without a match the post still gets the provider's title and thumbnail (no preview).
 *
 * Deezer's preview files are signed links that expire within the hour, so a Deezer preview is stored as
 * our own /api/music/preview/deezer/<id> path, which fetches a fresh link each time it plays.
 */

const TIMEOUT_MS = 3500;
const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/**
 * Cached for days per link (a failed lookup only for minutes, so a slow provider is retried);
 * never throws: null when nothing could be resolved.
 */
export async function getMusicMeta(url: string): Promise<MusicMeta | null> {
  "use cache";
  const meta = await resolve(url).catch(() => null);
  if (meta?.preview_url) cacheLife("days");
  else if (meta) cacheLife("hours");
  else cacheLife("minutes");
  return meta;
}

type Track = { title: string; artist: string | null; artwork: string | null; preview: string | null };

async function resolve(url: string): Promise<MusicMeta | null> {
  const embed = parseMusicUrl(url);
  if (!embed) return null;
  const provider = embed.provider;

  let title: string | null = null;
  let artist: string | null = null;
  let thumb: string | null = null;
  let track: Track | null = null;

  if (provider === "apple") {
    track = await appleLookup(url);
  } else if (provider === "deezer") {
    const id = deezerTrackId(url);
    track = id ? await deezerTrack(id) : null;
  } else {
    const o = await oembed(provider, url);
    thumb = o?.thumbnail ?? null;
    const guess = o ? await guessSong(provider, url, o) : null;
    if (guess) {
      title = guess.title;
      artist = guess.artist;
      if (guess.searchable) {
        track = (await itunesSearch(guess.title, guess.artist)) ?? (await deezerSearchBest(guess.title, guess.artist));
      }
    }
  }

  if (track) {
    // Keep the provider's title when the match is only close, so the post shows what was shared.
    title = title && !sameTitle(title, track.title) ? title : track.title;
    artist = track.artist ?? artist;
  }
  if (!title) return null;

  const artwork = track?.artwork ?? null;
  return {
    title,
    thumbnail_url: artwork ?? thumb,
    author_name: artist,
    artist,
    artwork_url: artwork,
    preview_url: track?.preview ?? null,
    provider,
    source_url: url,
  };
}

// ---- providers -------------------------------------------------------------------------

export async function getJson(endpoint: string, init?: RequestInit): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(endpoint, {
      ...init,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Accept: "application/json", ...init?.headers },
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Providers we only know through their oEmbed endpoint (Apple and Deezer have their own APIs). */
type LinkProvider = Exclude<MusicProvider, "apple" | "deezer">;

type OEmbed = { title: string; author: string | null; thumbnail: string | null };

const OEMBED: Record<LinkProvider, (url: string) => string> = {
  spotify: (url) => `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`,
  soundcloud: (url) => `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(url)}`,
  youtube: (url) => `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
};

async function oembed(provider: LinkProvider, url: string): Promise<OEmbed | null> {
  const data = await getJson(OEMBED[provider](url));
  const title = text(data?.title);
  if (!data || !title) return null;
  return { title, author: text(data.author_name), thumbnail: text(data.thumbnail_url) };
}

type Guess = { title: string; artist: string | null; searchable: boolean };

async function guessSong(provider: LinkProvider, url: string, o: OEmbed): Promise<Guess> {
  if (provider === "spotify") {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    if (parts[0]?.startsWith("intl-")) parts.shift();
    const [type, id] = parts;
    // Only single tracks have one song to preview; albums/playlists keep their title and cover.
    if (type !== "track") return { title: o.title, artist: null, searchable: false };
    return { title: o.title, artist: await spotifyArtist(id), searchable: true };
  }
  if (provider === "soundcloud") {
    // "Song by Artist"
    const m = o.title.match(/^(.*\S)\s+by\s+(.+)$/i);
    if (m) return { title: m[1], artist: m[2], searchable: true };
    return { title: o.title, artist: o.author, searchable: true };
  }
  // YouTube: usually "Artist - Song (Official Video)"; the channel is often "Artist - Topic" or "ArtistVEVO".
  const clean = o.title
    .replace(/[([](?:official|lyric|lyrics|audio|video|music video|visualizer|hd|4k|remastered)[^)\]]*[)\]]/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  const dash = clean.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (dash) return { title: dash[2].trim(), artist: dash[1].trim(), searchable: true };
  const channel = o.author?.replace(/\s*-\s*Topic$/i, "").replace(/VEVO$/i, "").trim() || null;
  return { title: clean, artist: channel, searchable: true };
}

/** The Spotify embed page carries the artist list in its JSON payload. */
async function spotifyArtist(trackId: string): Promise<string | null> {
  if (!/^[A-Za-z0-9]+$/.test(trackId)) return null;
  try {
    const res = await fetch(`https://open.spotify.com/embed/track/${trackId}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": BROWSER_UA, Accept: "text/html" },
    });
    if (!res.ok) return null;
    const m = (await res.text()).match(/"artists":\[\{"name":"([^"]+)"/);
    return m ? decodeJsonString(m[1]) : null;
  } catch {
    return null;
  }
}

function decodeJsonString(s: string): string {
  try {
    return JSON.parse(`"${s}"`) as string;
  } catch {
    return s;
  }
}

// ---- iTunes ----------------------------------------------------------------------------

type ItunesSong = {
  kind?: string;
  wrapperType?: string;
  trackName?: string;
  artistName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
};

function toTrack(r: ItunesSong): Track | null {
  const title = text(r.trackName);
  if (!title) return null;
  return {
    title,
    artist: text(r.artistName),
    // .../100x100bb.jpg → .../600x600bb.jpg
    artwork: text(r.artworkUrl100)?.replace(/\/\d+x\d+(bb)?(\.\w+)$/, "/600x600$1$2") ?? null,
    preview: text(r.previewUrl),
  };
}

const songs = (data: Record<string, unknown> | null) =>
  ((data?.results as ItunesSong[] | undefined) ?? []).filter((r) => r.kind === "song" || r.wrapperType === "track");

/** music.apple.com/…/album/name/123?i=456 (song 456) or …/song/name/456. */
async function appleLookup(url: string): Promise<Track | null> {
  const u = new URL(url);
  const id = u.searchParams.get("i") ?? u.pathname.split("/").filter(Boolean).pop() ?? "";
  if (!/^\d+$/.test(id)) return null;
  const found = songs(await getJson(`https://itunes.apple.com/lookup?id=${id}&entity=song`));
  return found.length ? toTrack(found[0]) : null;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s*[([].*?[)\]]\s*/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const sameTitle = (a: string, b: string) => norm(a) === norm(b);

/** Searches iTunes for "title artist" and picks the best match (exact title first, then artist). */
async function itunesSearch(title: string, artist: string | null): Promise<Track | null> {
  const term = [title, artist].filter(Boolean).join(" ").slice(0, 200);
  const found = songs(
    await getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=5`),
  ).filter((r) => r.previewUrl);
  if (!found.length) return null;

  const score = (r: ItunesSong) => matchScore(title, artist, r.trackName ?? "", r.artistName ?? "");
  const best = found.reduce((top, r) => (score(r) > score(top) ? r : top), found[0]);
  // Nothing in common with the title: better no preview than the wrong song.
  if (score(best) < 1) return null;
  return toTrack(best);
}

const UNWANTED = /\b(remix|live|karaoke|instrumental|cover|acoustic|sped up|slowed)\b/i;

/** How well a catalogue result matches the song we are looking for (title first, then artist). */
function matchScore(title: string, artist: string | null, rTitle: string, rArtist: string) {
  const t = norm(title);
  const a = artist ? norm(artist) : "";
  const rt = norm(rTitle);
  const ra = norm(rArtist);
  let s = 0;
  if (rTitle.toLowerCase() === title.toLowerCase()) s += 4;
  else if (rt === t) s += 3;
  else if (rt.includes(t) || t.includes(rt)) s += 1;
  if (a && (ra === a || ra.includes(a) || a.includes(ra))) s += 2;
  if (UNWANTED.test(rTitle) && !UNWANTED.test(title)) s -= 2;
  return s;
}

// ---- Deezer ----------------------------------------------------------------------------

export type DeezerTrack = {
  id?: number;
  title?: string;
  link?: string;
  preview?: string;
  artist?: { name?: string };
  album?: { cover_xl?: string; cover_big?: string; title?: string };
};

/** Stable, same-origin preview path for a Deezer track (see the module comment). */
export const deezerPreviewPath = (id: number | string) => `/api/music/preview/deezer/${id}`;

function deezerToTrack(d: DeezerTrack): Track | null {
  const title = text(d.title);
  if (!title || !d.id) return null;
  return {
    title,
    artist: text(d.artist?.name),
    artwork: text(d.album?.cover_xl) ?? text(d.album?.cover_big),
    preview: text(d.preview) ? deezerPreviewPath(d.id) : null,
  };
}

async function deezerTrack(id: string): Promise<Track | null> {
  const data = (await getJson(`https://api.deezer.com/track/${id}`)) as DeezerTrack | null;
  return data && !("error" in data) ? deezerToTrack(data) : null;
}

/** The freshly signed preview file of a Deezer track, or null. Never cached: the link expires. */
export async function deezerPreviewUrl(id: string): Promise<string | null> {
  if (!/^\d+$/.test(id)) return null;
  const data = (await getJson(`https://api.deezer.com/track/${id}`, { cache: "no-store" })) as DeezerTrack | null;
  const url = text(data?.preview);
  return url && url.startsWith("https://") ? url : null;
}

async function deezerSearchBest(title: string, artist: string | null): Promise<Track | null> {
  const q = artist ? `track:"${title}" artist:"${artist}"` : title;
  const data = await getJson(`https://api.deezer.com/search?q=${encodeURIComponent(q.slice(0, 200))}&limit=5`);
  const found = ((data?.data as DeezerTrack[] | undefined) ?? []).filter((d) => d.preview);
  if (!found.length) return null;
  const score = (d: DeezerTrack) => matchScore(title, artist, d.title ?? "", d.artist?.name ?? "");
  const best = found.reduce((top, d) => (score(d) > score(top) ? d : top), found[0]);
  return score(best) < 1 ? null : deezerToTrack(best);
}
