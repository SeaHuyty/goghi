"use client";

import { useMemo, useState } from "react";
import { createAvatar } from "@dicebear/core";
import * as notionists from "@dicebear/notionists";
import type { Author } from "@/lib/types";

const sizes = {
  xs: "size-7",
  sm: "size-9",
  md: "size-11",
  xl: "size-24 sm:size-28",
} as const;

const BACKGROUNDS = ["ffffff", "f4f4f4", "e4e4e4", "d0d0d0"];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function illustrated(seed: string) {
  return createAvatar(notionists, {
    seed,
    backgroundColor: [BACKGROUNDS[hash(seed) % BACKGROUNDS.length]],
  }).toDataUri();
}

export function Avatar({
  author,
  size = "md",
  ring = false,
}: {
  author: Pick<Author, "name" | "image_url">;
  size?: keyof typeof sizes;
  ring?: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const fallback = useMemo(() => illustrated(author.name || "goghi"), [author.name]);
  const src = author.image_url && !broken ? author.image_url : fallback;

  return (
    <span
      className={`${sizes[size]} inline-flex shrink-0 overflow-hidden rounded-full border-[length:var(--stroke)] border-ink bg-grey-50 ${
        ring ? "shadow-brut-sm" : ""
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- remote user-supplied URLs */}
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        ref={(el) => {
          if (el && el.complete && !el.naturalWidth && el.src !== fallback) setBroken(true);
        }}
        onError={() => setBroken(true)}
        className={`size-full object-cover ${src === fallback ? "grayscale" : ""}`}
      />
    </span>
  );
}
