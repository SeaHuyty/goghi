"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

/**
 * Small dropdown menu behaviour: Escape and clicks outside close it, focus moves to the first
 * item on open and back to the trigger on Escape, arrow keys move between items.
 */
export function useMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const close = useCallback((refocus = false) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const items = () => Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    items()[0]?.focus();

    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close(true);
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
      const list = items();
      if (list.length === 0) return;
      e.preventDefault();
      const at = list.indexOf(document.activeElement as HTMLElement);
      const next =
        e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : (at + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length;
      list[next].focus();
    };
    const onFocus = (e: FocusEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };

    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open, close]);

  const toggle = useCallback(() => setOpen((o) => !o), []);

  // Refs are returned on their own (not inside prop objects) so the React Compiler can tell they're only passed to `ref`.
  return { open, toggle, close, menuId, rootRef, triggerRef, menuRef };
}

/** Classes for a dropdown panel and its items, in the monochrome style. */
export const menuPanel =
  "nb-card absolute z-30 mt-2 flex min-w-44 flex-col p-1 shadow-[var(--shadow-sm)]";
export const menuItem =
  "flex w-full items-center gap-2.5 px-3 py-2 text-left font-mono text-xs font-bold uppercase tracking-wide hover:bg-ink hover:text-white focus-visible:bg-ink focus-visible:text-white focus-visible:outline-none disabled:opacity-50";
