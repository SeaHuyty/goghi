"use client"

import { useRef, useState, useTransition } from "react";
import type { User } from "@/lib/types";
import { addPost, uploadImage } from "@/lib/api/actions";
import { Avatar } from "@/components/ui/Avatar";
import { ImageIcon } from "@/components/ui/Icons";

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
    setOpen(false);
  }

  function onSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    if (!caption.trim() || pending) return;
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
        await addPost(caption, urls);
        reset();
      } catch {
        setFailed(true);
      }
    });
  }

  if (!open) {
    return (
      <div className="flex items-center gap-3 rounded-[28px] bg-card p-3 shadow-card ring-1 ring-border">
        <Avatar author={user} ring />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="h-11 min-w-0 flex-1 truncate rounded-full bg-background px-4 text-left text-sm text-muted transition-colors hover:bg-brand-soft hover:text-link"
        >
          Share something, {user.name.split(" ")[0]}…
        </button>
        <button
          type="button"
          aria-label="Add photo"
          onClick={() => setOpen(true)}
          className="grid size-11 place-items-center rounded-full bg-foreground text-background transition-transform hover:scale-105 active:scale-95"
        >
          <ImageIcon />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 rounded-[28px] bg-card p-4 shadow-card ring-1 ring-border">
      <div className="flex items-start gap-3">
        <Avatar author={user} ring />
        <textarea
          autoFocus
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="What's on your mind?"
          aria-label="Caption"
          rows={3}
          className="min-w-0 flex-1 resize-none rounded-2xl bg-background px-4 py-3 text-sm placeholder:text-muted focus:outline-none"
        />
      </div>

      {images.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {images.map((image, i) => (
            <li key={image.preview} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={image.preview} alt={image.file.name} className="size-20 rounded-2xl object-cover ring-1 ring-border" />
              <button
                type="button"
                aria-label={`Remove ${image.file.name}`}
                disabled={pending}
                onClick={() => removeImage(i)}
                className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-foreground text-background disabled:opacity-25"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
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
          className="flex items-center gap-2 rounded-full bg-background px-4 py-2 text-sm font-semibold ring-1 ring-border disabled:opacity-25"
        >
          <ImageIcon />
          Add photos
        </button>
        {notice && <span className="text-sm text-muted">{notice}</span>}
      </div>

      <div className="flex items-center justify-end gap-2">
        {failed && <span className="mr-auto text-sm text-muted">Couldn’t post. Try again.</span>}
        <button type="button" onClick={reset} disabled={pending} className="rounded-full px-4 py-2 text-sm font-semibold text-muted hover:opacity-80 disabled:opacity-25">
          Cancel
        </button>
        <button
          type="submit"
          disabled={!caption.trim() || pending}
          className="rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-80 disabled:opacity-25"
        >
          {pending ? "Posting…" : "Post"}
        </button>
      </div>
    </form>
  );
}
