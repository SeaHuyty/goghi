"use client"

import { useEffect, useRef, useState } from "react";
import type { User } from "@/lib/types";
import { addPost, uploadImage } from "@/lib/api/actions";
import { parseMusicUrl } from "@/lib/music";
import { Avatar } from "@/components/ui/Avatar";
import { ImageIcon, MusicIcon } from "@/components/ui/Icons";
import { TitleBar } from "@/components/ui/Window";
import { Asterisk } from "@/components/ui/shapes";
import { ComposerSong } from "./ComposerSong";
import { MusicPicker } from "./MusicPicker";
import { usePostFlight } from "./PostFlight";
import { scrollToElement } from "@/components/motion/Providers";

const MAX_IMAGES = 10;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
/**
 * Posting never resolves faster than this, so the flight lands and the progress reads as progress
 * (on a fast connection the server answers before the card is even in the air).
 */
const MIN_POSTING_MS = 2200;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Picked = { file: File; preview: string };
type Draft = { caption: string; images: Picked[]; musicUrl: string };

/** Links to /feed#compose (header tab, "New post" cards, profile) */
function isComposeLink(target: EventTarget | null) {
  const link = target instanceof Element ? target.closest("a[href]") : null;
  if (!link) return false;
  const url = new URL((link as HTMLAnchorElement).href, window.location.href);
  return url.origin === window.location.origin && url.pathname === "/feed" && url.hash === "#compose";
}

export function Composer({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const [images, setImages] = useState<Picked[]>([]);
  const [notice, setNotice] = useState("");
  const [caption, setCaption] = useState("");
  const [failed, setFailed] = useState(false);
  const flight = usePostFlight();
  const root = useRef<HTMLDivElement>(null);
  const submitButton = useRef<HTMLButtonElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [musicOpen, setMusicOpen] = useState(false);
  const [musicUrl, setMusicUrl] = useState("");

  const music = musicUrl.trim();
  const musicEmbed = music ? parseMusicUrl(music) : null;
  const musicInvalid = !!music && !musicEmbed;
  // A post needs words, photos or music; a pasted but unsupported link blocks posting.
  // Posting runs in the background (PostFlight), so the form is never locked while a post uploads.
  const canPost = (!!caption.trim() || images.length > 0 || !!musicEmbed) && !musicInvalid;

  function openComposer() {
    setOpen(true);
    // after the expanded form renders, bring it into view (the header is sticky: scroll-mt on the wrapper)
    requestAnimationFrame(() => {
      if (root.current) scrollToElement(root.current);
    });
  }

  // "New post" links point at /feed#compose. Arriving with the hash opens the composer; on the feed itself
  // the click is handled here, before Next's router or smooth scrolling, so it always opens (and the URL
  // doesn't collect "#compose#compose").
  useEffect(() => {
    // arriving from another page: open once the page has painted
    const frame = requestAnimationFrame(() => {
      if (window.location.hash !== "#compose") return;
      history.replaceState(history.state, "", window.location.pathname + window.location.search);
      openComposer();
    });
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!isComposeLink(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      openComposer();
    };
    window.addEventListener("click", onClick, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("click", onClick, true);
    };
  }, []);

  function addImages(files: FileList | null) {
    const chosen = Array.from(files ?? []);
    const valid = chosen.filter((f) => ACCEPTED_TYPES.includes(f.type) && f.size <= MAX_FILE_SIZE);
    const added = valid.slice(0, MAX_IMAGES - images.length);
    setImages([...images, ...added.map((file) => ({ file, preview: URL.createObjectURL(file) }))]);
    setNotice(
      added.length < chosen.length
        ? `Some files were skipped. Use JPEG, PNG, GIF or WebP up to 5 MB, at most ${MAX_IMAGES} images.`
        : "",
    );
  }

  function removeImage(index: number) {
    URL.revokeObjectURL(images[index].preview);
    setImages(images.filter((_, i) => i !== index));
  }

  function reset() {
    images.forEach((image) => URL.revokeObjectURL(image.preview));
    clear();
  }

  /** Empty the form without revoking photo previews (a post in flight still shows them). */
  function clear() {
    setCaption("");
    setImages([]);
    setNotice("");
    setFailed(false);
    setMusicUrl("");
    setMusicOpen(false);
    setOpen(false);
  }

  function removeMusic() {
    setMusicUrl("");
    setMusicOpen(false);
  }

  /** Put a draft that failed to post back into the composer. */
  function restore(draft: Draft) {
    setCaption(draft.caption);
    setImages(draft.images);
    setMusicUrl(draft.musicUrl);
    setMusicOpen(!!draft.musicUrl);
    setFailed(true);
    openComposer();
  }

  function onSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    if (!canPost) return;
    const draft: Draft = { caption, images, musicUrl: musicEmbed ? music : "" };
    const rect = submitButton.current?.getBoundingClientRect();
    const id = rect
      ? flight?.launch(
          rect,
          { image: images[0]?.preview, music: !!musicEmbed, text: caption.trim() },
          {
            author: { name: user.name, image_url: user.image_url },
            caption: caption.trim(),
            images: images.map((image) => image.preview),
            music: !!musicEmbed,
          },
        )
      : undefined;
    // The card flies off and the composer folds away at once; the upload carries on in the background.
    clear();
    void send(draft, id);
  }

  async function send(draft: Draft, id: number | undefined) {
    const started = performance.now();
    const report = (value: number, label: string) => {
      if (id !== undefined) flight?.progress(id, value, label);
    };
    // progress: photo uploads take the first 80%, publishing the rest
    const total = draft.images.length;
    try {
      const urls: string[] = [];
      for (const [i, { file }] of draft.images.entries()) {
        report(0.08 + (0.72 * i) / total, total > 1 ? `Uploading photo ${i + 1} of ${total}…` : "Uploading photo…");
        const formData = new FormData();
        formData.append("file", file);
        urls.push(await uploadImage(formData));
      }
      const publishing = total ? 0.82 : 0.3;
      report(publishing, "Publishing…");
      const post = await addPost(draft.caption, urls, draft.musicUrl || undefined);
      // Fill the rest of the bar over whatever is left of the minimum time, in a few steady steps.
      const left = Math.max(0, MIN_POSTING_MS - (performance.now() - started));
      const STEPS = 4;
      for (let k = 1; k <= STEPS; k++) {
        await wait(left / STEPS);
        report(publishing + ((1 - publishing) * k) / STEPS, k < STEPS ? "Publishing…" : "Almost there…");
      }
      if (id !== undefined && flight) flight.succeed(id, post);
      // the toast may still show a preview for a moment
      setTimeout(() => draft.images.forEach((image) => URL.revokeObjectURL(image.preview)), 10_000);
    } catch {
      if (id !== undefined && flight) flight.fail(id, () => restore(draft));
      else restore(draft);
    }
  }

  const firstName = user.name.split(" ")[0];

  if (!open) {
    return (
      <div ref={root} className="scroll-mt-28">

      <div className="nb-card flex items-center gap-3 p-3">
        <Avatar author={user} ring />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="nb-input h-11 min-w-0 flex-1 truncate px-4 text-left text-sm text-muted hover:shadow-[var(--shadow-sm)]"
        >
          Share something, {firstName}
          <span className="nb-blink" aria-hidden>
            _
          </span>
        </button>
        <button
          type="button"
          aria-label="New post with photos"
          onClick={() => setOpen(true)}
          className="nb-btn nb-btn-primary size-11 shrink-0"
        >
          <ImageIcon />
        </button>
      </div>
      </div>
    );
  }

  return (
    <div ref={root} className="scroll-mt-28">
    <form onSubmit={onSubmit} aria-label="New post" className="nb-card overflow-hidden">
      <TitleBar title="New post" code={user.name} />

      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <Avatar author={user} ring />
          <textarea
            autoFocus
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder={`What's on your mind, ${firstName}?`}
            aria-label="Caption"
            rows={3}
            className="min-w-0 flex-1 resize-none border-[length:var(--stroke)] border-ink bg-card px-4 py-3 text-sm placeholder:text-muted focus:shadow-[var(--shadow-sm)] focus:outline-none"
          />
        </div>

        {images.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Photos to post">
            {images.map((image, i) => (
              <li key={image.preview} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                <img
                  src={image.preview}
                  alt={image.file.name}
                  className="size-20 border-[length:var(--stroke)] border-ink object-cover"
                />
                <span className="nb-ink nb-caption absolute bottom-0 left-0 px-1 font-bold" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${image.file.name}`}
                 
                  onClick={() => removeImage(i)}
                  className="nb-ink absolute -right-2 -top-2 grid size-6 place-items-center rounded-full border-2 border-white text-sm font-bold leading-none disabled:opacity-40"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        {musicOpen && !musicEmbed && (
          <MusicPicker onPick={(hit) => setMusicUrl(hit.url)} onLink={setMusicUrl} onClose={removeMusic} />
        )}
        {musicEmbed && (
          <div className="flex flex-col gap-1.5">
            <ComposerSong url={music} embed={musicEmbed} photo={images[0]?.preview} />
            <div className="nb-caption flex gap-4 font-bold">
              <button
                type="button"
                onClick={() => {
                  setMusicUrl("");
                  setMusicOpen(true);
                }}
                className="underline-offset-2 hover:underline"
              >
                Change song
              </button>
              <button type="button" onClick={removeMusic} className="underline-offset-2 hover:underline">
                Remove
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInput}
            type="file"
            accept={ACCEPTED_TYPES.join(",")}
            multiple
            hidden
            onChange={(e) => {
              addImages(e.target.files);
              e.target.value = ""; // allow picking the same file again
            }}
          />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={images.length >= MAX_IMAGES}
            className="nb-btn px-4 py-1.5 text-xs"
          >
            <ImageIcon />
            Add photos
          </button>
          <button
            type="button"
            onClick={() => setMusicOpen(true)}
            disabled={musicOpen || !!musicEmbed}
            aria-expanded={musicOpen}
            className="nb-btn px-4 py-1.5 text-xs"
          >
            <MusicIcon />
            Add music
          </button>
          <span className="nb-caption text-muted">
            {images.length}/{MAX_IMAGES} · JPEG PNG GIF WEBP · 5 MB
          </span>
        </div>

        <p role="status" className="nb-caption empty:hidden">
          {notice && (
            <span className="flex items-start gap-1.5 font-bold">
              <Asterisk className="mt-0.5 size-3 shrink-0" />
              {notice}
            </span>
          )}
        </p>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t-2 border-dashed border-ink pt-3">
          {failed && (
            <span role="alert" className="nb-tag mr-auto border-dashed">
              Couldn’t post. Try again
            </span>
          )}
          <button type="button" onClick={reset} className="nb-btn px-4 py-1.5 text-xs">
            Cancel
          </button>
          <button ref={submitButton} type="submit" disabled={!canPost} className="nb-btn nb-btn-primary px-5 py-1.5 text-xs">
            Post
          </button>
        </div>
      </div>
    </form>
    </div>
  );
}
