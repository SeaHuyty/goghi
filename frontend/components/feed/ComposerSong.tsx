"use client";

import "./feed.css";
import { useEffect, useRef, useState } from "react";
import type { MusicMeta } from "@/lib/types";
import { previewMusic } from "@/lib/api/comment-actions";
import { PROVIDER_NAMES, type MusicEmbed } from "@/lib/music";
import { Asterisk } from "@/components/ui/shapes";
import { PauseIcon, PlayIcon } from "@/components/audio/icons";
import { SongLine } from "@/components/audio/SongLine";

type Lookup = { url: string; meta: MusicMeta | null };

/**
 * The Composer's music preview: the same compact song line and cover a post shows, resolved on
 * the server (title, artist, album art, preview) once the link stops changing.
 */
export function ComposerSong({ url, embed, photo }: { url: string; embed: MusicEmbed; photo?: string }) {
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      previewMusic(url)
        .then((meta) => alive && setLookup({ url, meta }))
        .catch(() => alive && setLookup({ url, meta: null }));
    }, 450);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [url]);

  const loading = lookup?.url !== url;
  const meta = loading ? null : lookup.meta;
  const provider = PROVIDER_NAMES[embed.provider];
  const cover = photo ?? meta?.artwork_url ?? meta?.thumbnail_url ?? null;

  function toggle() {
    const a = audio.current;
    if (!a) return;
    if (!a.paused) {
      a.pause();
      return;
    }
    // Only one song at a time: stop the feed's player first.
    document.querySelectorAll<HTMLAudioElement>("audio[data-goghi-audio]").forEach((el) => el.pause());
    void a.play().catch(() => setPlaying(false));
  }

  return (
    <div role="group" aria-label="Music preview" className="flex items-center gap-3 border-[length:var(--stroke)] border-ink bg-grey-50 p-2.5">
      <span className="relative size-14 shrink-0 overflow-hidden border-2 border-ink bg-card">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- local photo preview or remote album art
          <img src={cover} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
        ) : (
          <span className="feed-halftone grid size-full place-items-center">
            <Asterisk className={`size-5 ${loading ? "nb-spin" : ""}`} />
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        {loading ? (
          <span className="nb-caption font-bold text-muted">Looking up the song…</span>
        ) : (
          <SongLine title={meta?.title ?? `${provider} link`} artist={meta?.artist} className="text-sm font-bold" />
        )}
        <span className="nb-caption mt-1 block text-[10px] font-bold text-muted">
          via {provider}
          {!loading && (meta?.preview_url ? " · 30-second preview" : " · no preview, plays on " + provider)}
        </span>
      </span>
      {meta?.preview_url && (
        <>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause preview" : "Play preview"}
            aria-pressed={playing}
            className="nb-ink grid size-9 shrink-0 place-items-center rounded-full"
          >
            {playing ? <PauseIcon className="size-4" /> : <PlayIcon className="size-4" />}
          </button>
          <audio
            ref={audio}
            src={meta.preview_url}
            preload="none"
            data-goghi-preview=""
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            className="hidden"
          />
        </>
      )}
    </div>
  );
}
