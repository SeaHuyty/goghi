"use client";

import { useEffect, useRef } from "react";
import { CloseIcon } from "@/components/ui/Icons";

/** Full-size photo in a modal <dialog>: Escape, the close button or a click outside closes it. */
export function Lightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    // Removing the element on unmount ends the modal state, so no cleanup is needed
    // (closing here would fire onClose during React's dev double-mount).
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={alt}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className="m-auto max-h-[92vh] max-w-[94vw] border-0 bg-transparent p-0 backdrop:bg-black/85"
    >
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element -- remote user-supplied URL */}
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className="block max-h-[88vh] max-w-[94vw] border-[length:var(--stroke)] border-white object-contain"
        />
        <button
          type="button"
          autoFocus
          onClick={() => ref.current?.close()}
          aria-label="Close photo"
          className="nb-ink absolute right-2 top-2 grid size-10 place-items-center rounded-full border-2 border-white"
        >
          <CloseIcon className="size-5" />
        </button>
      </div>
    </dialog>
  );
}
