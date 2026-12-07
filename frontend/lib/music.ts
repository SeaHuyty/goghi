// Music links on posts → the providers' official embedded players. Client-safe (no server-only code).
// Keep the hosts in sync with musicHosts in post-service (internal/post/rules.go).

export type MusicProvider = "spotify" | "soundcloud" | "youtube" | "apple" | "deezer";

export type MusicEmbed = {
  provider: MusicProvider;
  embedUrl: string;
  /** Player height in px; null means a 16:9 video player. */
  height: number | null;
};

export const PROVIDER_NAMES: Record<MusicProvider, string> = {
  spotify: "Spotify",
  soundcloud: "SoundCloud",
  youtube: "YouTube",
  apple: "Apple Music",
  deezer: "Deezer",
};

const SPOTIFY_TYPES = new Set(["track", "album", "playlist", "episode", "show", "artist"]);
const YOUTUBE_ID = /^[\w-]{6,20}$/;

function youtubeId(u: URL): string | null {
  if (u.hostname === "youtu.be") return u.pathname.split("/")[1] || null;
  const v = u.searchParams.get("v");
  if (v) return v;
  const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/);
  return m ? m[1] : null;
}

/** deezer.com/track/123 or deezer.com/en/track/123 → "123". */
export function deezerTrackId(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (!["www.deezer.com", "deezer.com"].includes(u.hostname.toLowerCase())) return null;
    const m = u.pathname.match(/^\/(?:[a-z]{2}\/)?track\/(\d+)\/?$/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

/** Turns a supported music link into its embedded player, or null when the link isn't supported. */
export function parseMusicUrl(raw: string | null | undefined): MusicEmbed | null {
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.port || u.pathname === "/" || raw.length > 500) return null;
  const host = u.hostname.toLowerCase();

  switch (host) {
    case "open.spotify.com": {
      // /track/ID, also /intl-xx/track/ID
      const parts = u.pathname.split("/").filter(Boolean);
      if (parts[0]?.startsWith("intl-")) parts.shift();
      const [type, id] = parts;
      if (!SPOTIFY_TYPES.has(type) || !id || !/^[A-Za-z0-9]+$/.test(id)) return null;
      const compact = type === "track" || type === "episode";
      return { provider: "spotify", embedUrl: `https://open.spotify.com/embed/${type}/${id}`, height: compact ? 152 : 352 };
    }
    case "soundcloud.com":
    case "on.soundcloud.com": {
      const clean = `https://${host}${u.pathname}`;
      return {
        provider: "soundcloud",
        embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(clean)}&color=%23000000&visual=false`,
        height: 166,
      };
    }
    case "music.youtube.com":
    case "www.youtube.com":
    case "youtube.com":
    case "youtu.be": {
      const id = youtubeId(u);
      if (!id || !YOUTUBE_ID.test(id)) return null;
      return { provider: "youtube", embedUrl: `https://www.youtube-nocookie.com/embed/${id}`, height: null };
    }
    case "music.apple.com": {
      const song = u.searchParams.get("i");
      const query = song ? `?i=${encodeURIComponent(song)}` : "";
      return { provider: "apple", embedUrl: `https://embed.music.apple.com${u.pathname}${query}`, height: song ? 175 : 450 };
    }
    case "www.deezer.com":
    case "deezer.com": {
      const id = deezerTrackId(raw);
      if (!id) return null;
      return { provider: "deezer", embedUrl: `https://widget.deezer.com/widget/dark/track/${id}`, height: 152 };
    }
    default:
      return null;
  }
}
