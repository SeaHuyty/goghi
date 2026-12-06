"use client"

import { useEffect, useId, useRef, useState, useTransition } from "react";
import type { User } from "@/lib/types";
import { addPost, uploadImage } from "@/lib/api/actions";
import { parseMusicUrl } from "@/lib/music";
import { Avatar } from "@/components/ui/Avatar";
import { CloseIcon, ImageIcon, MusicIcon } from "@/components/ui/Icons";
import { TitleBar } from "@/components/ui/Window";
import { Asterisk } from "@/components/ui/shapes";
import { MusicSleeve } from "./MusicSleeve";

const MAX_IMAGES = 10;
// Keep in sync with MaxUploadSize and the allowed types in post-service.
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

type Picked = { file: File; preview: string };

export function Composer({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const [images, setImages] = useState<Picked[]>([]);
  const [notice, setNotice] = useState("");
  const [caption, setCaption] = useState("");
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const [musicOpen, setMusicOpen] = useState(false);
  const [musicUrl, setMusicUrl] = useState("");
  const musicId = useId();

  const music = musicUrl.trim();
  const musicEmbed = music ? parseMusicUrl(music) : null;
  const musicInvalid = !!music && !musicEmbed;
  // A post needs words, photos or music; a pasted but unsupported link blocks posting.
  const canPost = (!!caption.trim() || images.length > 0 || !!musicEmbed) && !musicInvalid && !pending;

  // "New post" links point at #compose: open the composer instead of only scrolling to it.
  useEffect(() => {
    const openFromHash = () => {
      if (window.location.hash === "#compose") setOpen(true);
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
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

  function onSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    if (!canPost) return;
    setFailed(false);

    startTransition(async () => {
      try {
        // One at a time, so each request stays under the body size limit and the order is kept.
        const urls: string[] = [];
        for (const { file } of images) {
          const formData = new FormData();
          formData.append("file", file);
          urls.push(await uploadImage(formData));
        }
        await addPost(caption, urls, musicEmbed ? music : undefined);
        reset();
      } catch {
        setFailed(true);
      }
    });
  }

  const firstName = user.name.split(" ")[0];

  if (!open) {
    return (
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
    );
  }

  return (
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
                  disabled={pending}
                  onClick={() => removeImage(i)}
                  className="nb-ink absolute -right-2 -top-2 grid size-6 place-items-center rounded-full border-2 border-white text-sm font-bold leading-none disabled:opacity-40"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        {musicOpen && (
          <div className="flex flex-col gap-2">
            <label htmlFor={musicId} className="nb-caption flex items-center gap-1.5 font-bold">
              <MusicIcon className="size-3.5" /> Music link
            </label>
            <div className="nb-input flex items-center gap-2 py-1 pl-3.5 pr-1">
              <input
                id={musicId}
                type="url"
                inputMode="url"
                autoFocus
                value={musicUrl}
                onChange={(e) => setMusicUrl(e.target.value)}
                placeholder="https://open.spotify.com/track/…"
                aria-invalid={musicInvalid}
                aria-describedby={`${musicId}-hint`}
                className="h-9 min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted focus:outline-none focus-visible:outline-none"
              />
              <button
                type="button"
                onClick={removeMusic}
                disabled={pending}
                aria-label="Remove music"
                className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-grey-50"
              >
                <CloseIcon className="size-4" />
              </button>
            </div>
            <p id={`${musicId}-hint`} className="nb-caption" aria-live="polite">
              {musicInvalid ? (
                <span className="flex items-start gap-1.5 font-bold">
                  <Asterisk className="mt-0.5 size-3 shrink-0" />
                  Unsupported link: paste a Spotify, SoundCloud, YouTube or Apple Music link
                </span>
              ) : (
                <span className="text-muted">Spotify · SoundCloud · YouTube (Music) · Apple Music</span>
              )}
            </p>
            {musicEmbed && (
              <div className="border-x-[length:var(--stroke)] border-ink" aria-label="Music preview" role="group">
                <MusicSleeve url={music} meta={null} coverUrl={images[0]?.preview} compact />
              </div>
            )}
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
            disabled={pending || images.length >= MAX_IMAGES}
            className="nb-btn px-4 py-1.5 text-xs"
          >
            <ImageIcon />
            Add photos
          </button>
          <button
            type="button"
            onClick={() => setMusicOpen(true)}
            disabled={pending || musicOpen}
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
          <button type="button" onClick={reset} disabled={pending} className="nb-btn px-4 py-1.5 text-xs">
            Cancel
          </button>
          <button type="submit" disabled={!canPost} className="nb-btn nb-btn-primary px-5 py-1.5 text-xs">
            {pending ? (
              <>
                <Asterisk className="nb-spin size-3.5" />
                {images.length > 0 ? "Uploading…" : "Posting…"}
              </>
            ) : (
              "Post"
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
