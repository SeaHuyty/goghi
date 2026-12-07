"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { MusicHit } from "@/lib/types";
import { findMusic } from "@/lib/api/comment-actions";
import { parseMusicUrl, PROVIDER_NAMES } from "@/lib/music";
import { CloseIcon, MusicIcon } from "@/components/ui/Icons";
import { Asterisk } from "@/components/ui/shapes";
import { PauseIcon, PlayIcon } from "@/components/audio/icons";

type Filter = "all" | MusicHit["provider"];
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "apple", label: "Apple Music" },
  { id: "deezer", label: "Deezer" },
];

const looksLikeLink = (q: string) => /^https?:\/\//i.test(q.trim());

/**
 * "Add music": popular songs straight away, search across Apple Music and Deezer as you type, or paste a
 * Spotify / YouTube / SoundCloud / Apple Music / Deezer link. Songs with a 30-second preview (the ones
 * that play in the feed) are listed first; each can be tried before picking it.
 */
export function MusicPicker({
  onPick,
  onLink,
  onClose,
}: {
  onPick: (hit: MusicHit) => void;
  onLink: (url: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [result, setResult] = useState<{ query: string; hits: MusicHit[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const inputId = useId();

  const q = query.trim();
  const isLink = looksLikeLink(q);
  const linkOk = isLink && !!parseMusicUrl(q);

  // Search as you type (debounced); an empty box lists popular songs.
  useEffect(() => {
    if (isLink) return;
    let alive = true;
    const timer = setTimeout(
      () => {
        findMusic(q)
          .then((hits) => {
            if (!alive) return;
            setResult({ query: q, hits });
            setFailed(false);
          })
          .catch(() => alive && setFailed(true));
      },
      q ? 350 : 0,
    );
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [q, isLink]);

  // A pasted, supported link is taken as is.
  useEffect(() => {
    if (linkOk) onLink(q);
  }, [linkOk, q, onLink]);

  // Stop the try-out when the picker closes.
  useEffect(() => () => audio.current?.pause(), []);

  const loading = !isLink && result?.query !== q && !failed;
  const hits = (result?.hits ?? []).filter((h) => filter === "all" || h.provider === filter);

  function tryOut(hit: MusicHit) {
    const a = audio.current;
    if (!a || !hit.preview) return;
    if (playing === hit.key) {
      a.pause();
      return;
    }
    document.querySelectorAll<HTMLAudioElement>("audio").forEach((el) => el !== a && el.pause());
    a.src = hit.preview;
    setPlaying(hit.key);
    void a.play().catch(() => setPlaying(null));
  }

  function pick(hit: MusicHit) {
    audio.current?.pause();
    onPick(hit);
  }

  return (
    <div className="flex flex-col gap-2 border-[length:var(--stroke)] border-ink bg-card">
      <div className="flex items-center gap-2 border-b-[length:var(--stroke)] border-ink py-1 pl-3 pr-1">
        <MusicIcon className="size-4 shrink-0" />
        <label htmlFor={inputId} className="sr-only">
          Search songs or paste a link
        </label>
        <input
          id={inputId}
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search songs, artists, or paste a link"
          className="h-9 min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted focus:outline-none focus-visible:outline-none"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close music search"
          className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-grey-50"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      {isLink ? (
        <p className="nb-caption flex items-start gap-1.5 px-3 pb-3 font-bold" aria-live="polite">
          {linkOk ? (
            <>
              <Asterisk className="nb-spin mt-0.5 size-3 shrink-0" /> Adding link…
            </>
          ) : (
            <>
              <Asterisk className="mt-0.5 size-3 shrink-0" />
              Unsupported link: paste a Spotify, Apple Music, Deezer, SoundCloud or YouTube link
            </>
          )}
        </p>
      ) : (
        <>
          <div className="flex items-center gap-2 px-3">
            <p className="nb-caption min-w-0 flex-1 truncate font-bold">{q ? `Results for “${q}”` : "Popular now"}</p>
            <div role="radiogroup" aria-label="Platform" className="flex shrink-0 gap-1">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="radio"
                  aria-checked={filter === f.id}
                  onClick={() => setFilter(f.id)}
                  className={`rounded-full border-2 border-ink px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                    filter === f.id ? "bg-ink text-white" : "bg-card"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <ul className="max-h-72 overflow-y-auto overscroll-contain px-1 pb-1" aria-busy={loading} data-lenis-prevent>
            {loading &&
              Array.from({ length: 5 }, (_, i) => (
                <li key={i} className="flex items-center gap-3 px-2 py-2" aria-hidden>
                  <span className="size-11 shrink-0 animate-pulse bg-grey-50" />
                  <span className="flex flex-1 flex-col gap-1.5">
                    <span className="h-3 w-2/3 animate-pulse rounded bg-grey-50" />
                    <span className="h-2.5 w-1/3 animate-pulse rounded bg-grey-50" />
                  </span>
                </li>
              ))}
            {!loading && failed && <li className="px-3 py-4 text-sm text-muted">Couldn’t search right now. Try again.</li>}
            {!loading && !failed && hits.length === 0 && (
              <li className="px-3 py-4 text-sm text-muted">No songs found. Try another name, or paste a link.</li>
            )}
            {!loading &&
              hits.map((hit) => (
                <li key={hit.key} className="group flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-grey-50">
                  <button
                    type="button"
                    onClick={() => pick(hit)}
                    className={`flex min-w-0 flex-1 items-center gap-3 text-left ${hit.preview ? "" : "opacity-60"}`}
                  >
                    <span className="size-11 shrink-0 overflow-hidden border-2 border-ink bg-grey-50">
                      {hit.artwork && (
                        // eslint-disable-next-line @next/next/no-img-element -- remote album art
                        <img src={hit.artwork} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-sm font-bold">{hit.title}</span>
                      <span className="block truncate text-xs text-muted">
                        {hit.artist ?? "Unknown artist"} · {PROVIDER_NAMES[hit.provider]}
                        {!hit.preview && " · no preview"}
                      </span>
                    </span>
                  </button>
                  {hit.preview && (
                    <button
                      type="button"
                      onClick={() => tryOut(hit)}
                      aria-label={playing === hit.key ? `Pause ${hit.title}` : `Play a preview of ${hit.title}`}
                      aria-pressed={playing === hit.key}
                      className={`grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink ${
                        playing === hit.key ? "bg-ink text-white" : "bg-card"
                      }`}
                    >
                      {playing === hit.key ? <PauseIcon className="size-3.5" /> : <PlayIcon className="size-3.5" />}
                    </button>
                  )}
                </li>
              ))}
          </ul>
        </>
      )}
      <audio ref={audio} preload="none" onEnded={() => setPlaying(null)} onPause={() => setPlaying(null)} className="hidden" />
    </div>
  );
}
