"use client";

import { useRef, useState } from "react";
import type { PostImage } from "@/lib/types";

const MIN_RATIO = 4 / 5;
const MAX_RATIO = 1.91;
const FALLBACK_RATIO = 4 / 3; // until real dimensions are known

const clamp = (r: number) => Math.min(MAX_RATIO, Math.max(MIN_RATIO, r));

export function PostImages({ images }: { images: PostImage[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  // Natural ratio per image id: from width/height if the API sends them, else measured on load.
  const [measured, setMeasured] = useState<Record<string, number>>({});
  // Images that failed to load get a retro placeholder instead of a broken-image icon.
  const [failed, setFailed] = useState<Record<string, true>>({});

  if (images.length === 0) return null;

  const ratioOf = (img: PostImage) =>
    img.width && img.height ? img.width / img.height : measured[img.id];

  const first = ratioOf(images[0]);
  const box = first ? clamp(first) : FALLBACK_RATIO;

  const onScroll = () => {
    const el = ref.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  const measure = (id: string, el: HTMLImageElement | null) => {
    if (!el || !el.complete) return;
    // The image can fail before React attaches onError (server-rendered HTML), so check here too.
    if (!el.naturalWidth) {
      setFailed((f) => (f[id] ? f : { ...f, [id]: true }));
      return;
    }
    const r = el.naturalWidth / el.naturalHeight;
    setMeasured((m) => (m[id] === r ? m : { ...m, [id]: r }));
  };

  const go = (step: number) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: step * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="group/photos relative overflow-hidden border-y-[length:var(--stroke)] border-ink bg-grey-50">
      <div
        ref={ref}
        onScroll={onScroll}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
      >
        {images.map((image, i) => {
          const r = ratioOf(image);
          // Crop only when the image is close to the box; otherwise show it whole.
          const fits = !r || Math.abs(r - box) / box < 0.15;
          return (
            <div
              key={image.id}
              style={{ aspectRatio: box }}
              className="w-full shrink-0 snap-center"
            >
              {failed[image.id] ? (
                <div className="nb-photo-fallback grid size-full place-items-center" role="img" aria-label={`Photo ${i + 1} of ${images.length} could not be loaded`}>
                  <span className="nb-tag border-ink bg-card px-3 py-1 text-ink">✕ Photo unavailable</span>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- remote user-supplied URLs
                <img
                  ref={(el) => measure(image.id, el)}
                  onLoad={(e) => measure(image.id, e.currentTarget)}
                  onError={() => setFailed((f) => ({ ...f, [image.id]: true }))}
                  src={image.url}
                  alt={`Photo ${i + 1} of ${images.length}`}
                  loading={i === 0 ? "eager" : "lazy"}
                  referrerPolicy="no-referrer"
                  className={`size-full ${fits ? "object-cover" : "object-contain"}`}
                />
              )}
            </div>
          );
        })}
      </div>

      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={index === 0}
            aria-label="Previous photo"
            className="nb-btn absolute left-3 top-1/2 hidden size-9 -translate-y-1/2 text-lg sm:inline-flex sm:disabled:hidden"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={index === images.length - 1}
            aria-label="Next photo"
            className="nb-btn absolute right-3 top-1/2 hidden size-9 -translate-y-1/2 text-lg sm:inline-flex sm:disabled:hidden"
          >
            ›
          </button>
        </>
      )}

      {images.length > 1 && (
        <div
          className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border-2 border-ink bg-card px-2.5 py-1.5"
          role="status"
          aria-label={`Photo ${index + 1} of ${images.length}`}
        >
          {images.map((image, i) => (
            <span
              key={image.id}
              className={`h-2 rounded-full border border-ink transition-all motion-reduce:transition-none ${
                i === index ? "w-5 bg-ink" : "w-2 bg-card"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
