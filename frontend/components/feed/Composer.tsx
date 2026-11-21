"use client"

import { useState, useTransition } from "react";
import type { User } from "@/lib/types";
import { addPost } from "@/lib/api/actions";
import { Avatar } from "@/components/ui/Avatar";
import { ImageIcon } from "@/components/ui/Icons";

const MAX_IMAGES = 10;
// Design-only for now. TODO(you): open a create-post flow -> POST /post {caption, user_id, images:[{url}]}
export function Composer({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const [imageUrls, setImageUrls] = useState<string[]>([])
  const [draftUrl, setDraftUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function addImage() {
    const url = draftUrl.trim();
    try {
      const u = new URL(url);
      if (u.protocol !== "http:" && u.protocol !== "https:") return;
    } catch {
      return;
    }
    if (imageUrls.length >= MAX_IMAGES) return;
    setImageUrls([...imageUrls, url]);
    setDraftUrl("");
  }

  function reset() {
    setCaption("");
    setImageUrls([]);
    setDraftUrl("");
    setFailed(false);
    setOpen(false);
  }

  function onSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    if (!caption.trim() || pending) return;

    startTransition(async () => {
      try {
        await addPost(caption, imageUrls);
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

      {imageUrls.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {imageUrls.map((url, i) => (
            <li key={url + i} className="flex items-center gap-1 rounded-full bg-background py-1 pl-3 pr-1 text-xs">
              <span className="max-w-48 truncate">{url}</span>
              <button
                type="button"
                aria-label="Remove image"
                onClick={() => setImageUrls(imageUrls.filter((_, j) => j !== i))}
                className="grid size-5 place-items-center rounded-full hover:bg-border"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center gap-2">
        <input
          value={draftUrl}
          onChange={(e) => setDraftUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addImage();
            }
          }}
          placeholder="Image URL (https://…)"
          aria-label="Image URL"
          className="h-10 min-w-0 flex-1 rounded-full bg-background px-4 text-sm placeholder:text-muted focus:outline-none"
        />
        <button
          type="button"
          onClick={addImage}
          disabled={!draftUrl.trim() || imageUrls.length >= MAX_IMAGES}
          className="rounded-full bg-background px-4 py-2 text-sm font-semibold ring-1 ring-border disabled:opacity-25"
        >
          Add
        </button>
      </div>

      <div className="flex items-center justify-end gap-2">
        {failed && <span className="mr-auto text-sm text-muted">Couldn’t post. Try again.</span>}
        <button type="button" onClick={reset} className="rounded-full px-4 py-2 text-sm font-semibold text-muted hover:opacity-80">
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
