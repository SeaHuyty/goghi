"use client";

import Link from "next/link";
import { useState } from "react";
import type { CommentWithAuthor } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { Lightbox } from "./Lightbox";

function Content({ text }: { text: string }) {
  const m = text.match(/^(@\S+)([\s\S]*)$/);
  if (!m) return <>{text}</>;
  return (
    <>
      <span className="bg-ink px-1 font-mono text-[0.8125rem] font-bold text-white">{m[1]}</span>
      {m[2]}
    </>
  );
}

export function CommentItem({
  comment,
  onReply,
}: {
  comment: CommentWithAuthor;
  onReply?: (comment: CommentWithAuthor) => void;
}) {
  const [zoom, setZoom] = useState(false);
  const [broken, setBroken] = useState(false);
  const alt = `Photo from ${comment.author.name}`;

  return (
    <div className="flex items-start gap-3">
      <Link href={`/profile/${comment.author.id}`} aria-hidden tabIndex={-1} className="shrink-0">
        <Avatar author={comment.author} size="sm" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="border-2 border-ink bg-card px-3.5 py-2.5 shadow-brut-sm">
          <div className="flex items-baseline gap-2 leading-tight">
            <Link
              href={`/profile/${comment.author.id}`}
              className="truncate text-sm font-bold underline-offset-2 hover:underline"
            >
              {comment.author.name}
            </Link>
            <TimeAgo iso={comment.created_at} className="shrink-0 text-xs text-muted" />
          </div>
          {comment.content && (
            <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed">
              <Content text={comment.content} />
            </p>
          )}
          {comment.image_url &&
            (broken ? (
              <span className="nb-tag mt-2 border-dashed">✕ Photo unavailable</span>
            ) : (
              <button
                type="button"
                onClick={() => setZoom(true)}
                aria-label={`${alt}, open full size`}
                className="mt-2 block w-fit cursor-zoom-in"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- remote user-supplied URL */}
                <img
                  src={comment.image_url}
                  alt={alt}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setBroken(true)}
                  className="block max-h-64 max-w-full border-2 border-ink object-contain"
                />
              </button>
            ))}
        </div>
        {onReply && (
          <button
            type="button"
            onClick={() => onReply(comment)}
            aria-label={`Reply to ${comment.author.name}`}
            className="ml-1 mt-1.5 px-1 font-mono text-[11px] font-bold uppercase tracking-wide text-muted underline-offset-2 hover:text-ink hover:underline"
          >
            ↳ Reply
          </button>
        )}
      </div>
      {zoom && comment.image_url && <Lightbox src={comment.image_url} alt={alt} onClose={() => setZoom(false)} />}
    </div>
  );
}
