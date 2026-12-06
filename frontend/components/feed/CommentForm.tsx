"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import type { CommentWithAuthor } from "@/lib/types";
import { addComment, uploadImage } from "@/lib/api/actions";
import { ImageIcon } from "@/components/ui/Icons";

// Same rules as the Composer and post-service uploads.
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

export type ReplyTarget = { parentId: string; name: string };

export function CommentForm({
  postId,
  replyTo,
  onCancelReply,
  onPosted,
  autoFocus = false,
}: {
  postId: string;
  /** Focus the input on mount (the inline panel opened by a click). */
  autoFocus?: boolean;
  replyTo?: ReplyTarget | null;
  onCancelReply?: () => void;
  onPosted?: (comment: CommentWithAuthor) => void;
}) {
  const [text, setText] = useState(replyTo ? `@${replyTo.name.split(" ")[0]} ` : "");
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null);
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  // Shown when the form lives on a feed card, where the new comment itself is not visible.
  const [posted, setPosted] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // Free the blob preview when it is replaced or the form goes away.
  useEffect(() => {
    if (!photo) return;
    return () => URL.revokeObjectURL(photo.preview);
  }, [photo]);

  const canSend = (!!text.trim() || !!photo) && !pending;

  function pick(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type) || file.size > MAX_FILE_SIZE) {
      setNotice("Use a JPEG, PNG, GIF or WebP photo up to 5 MB.");
      return;
    }
    setNotice("");
    setPosted(false);
    setPhoto({ file, preview: URL.createObjectURL(file) });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSend) return;

    startTransition(async () => {
      try {
        let imageUrl: string | undefined;
        if (photo) {
          const formData = new FormData();
          formData.append("file", photo.file);
          imageUrl = await uploadImage(formData);
        }
        const comment = await addComment(postId, text, replyTo?.parentId, imageUrl);
        setText("");
        setPhoto(null);
        setFailed(false);
        if (onPosted) onPosted(comment);
        else setPosted(true);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      {replyTo && (
        <div className="flex items-center gap-2 px-1 text-xs">
          <span className="nb-tag">Reply</span>
          <span className="truncate text-muted">
            to <span className="font-bold text-ink">{replyTo.name}</span>
          </span>
          <button type="button" onClick={onCancelReply} className="ml-auto font-mono font-bold uppercase underline underline-offset-2">
            Cancel
          </button>
        </div>
      )}

      {photo && (
        <div className="relative w-fit px-1 pt-1">
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
          <img
            src={photo.preview}
            alt={`Photo to attach: ${photo.file.name}`}
            className="size-20 border-[length:var(--stroke)] border-ink object-cover"
          />
          <button
            type="button"
            aria-label={`Remove ${photo.file.name}`}
            disabled={pending}
            onClick={() => setPhoto(null)}
            className="nb-ink absolute -right-1.5 -top-1 grid size-6 place-items-center rounded-full border-2 border-white text-sm font-bold leading-none disabled:opacity-40"
          >
            ×
          </button>
        </div>
      )}

      <form onSubmit={onSubmit} className="nb-input flex items-center gap-1.5 py-1 pl-3.5 pr-1">
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setPosted(false);
          }}
          placeholder={replyTo ? `Reply to ${replyTo.name}…` : "Write a comment…"}
          aria-label={replyTo ? `Reply to ${replyTo.name}` : "Write a comment"}
          maxLength={2000}
          autoFocus={autoFocus || !!replyTo}
          onFocus={(e) => {
            // Put the cursor after the "@name " prefill.
            const end = e.currentTarget.value.length;
            e.currentTarget.setSelectionRange(end, end);
          }}
          className="h-10 min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted focus:outline-none focus-visible:outline-none"
        />
        <input
          ref={fileInput}
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          hidden
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = ""; // allow picking the same file again
          }}
        />
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={pending}
          aria-label={photo ? "Change the photo" : "Add a photo"}
          title="Add a photo"
          className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-grey-50 disabled:opacity-40"
        >
          <ImageIcon className="size-[18px]" />
        </button>
        <button type="submit" disabled={!canSend} className="nb-btn nb-btn-primary px-3.5 py-1 text-xs">
          {pending ? "…" : replyTo ? "Reply" : "Post"}
        </button>
      </form>
      <p aria-live="polite" className="px-1 text-xs empty:hidden">
        {notice ? (
          <span className="font-bold">✕ {notice}</span>
        ) : failed ? (
          <span className="font-bold">✕ Couldn’t post your comment. Try again.</span>
        ) : posted ? (
          <>
            <span className="font-bold">✓ Comment posted.</span>{" "}
            <Link href={`/post/${postId}#comments`} className="font-mono font-bold uppercase underline underline-offset-2">
              View comments
            </Link>
          </>
        ) : null}
      </p>
    </div>
  );
}
