"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Author } from "@/lib/types";
import { logout } from "@/lib/api/auth-actions";
import { Avatar } from "@/components/ui/Avatar";
import { LogoutIcon, UserIcon } from "@/components/ui/Icons";

/** Avatar button in the header that opens Profile / Log out. Closes on Escape or a click outside. */
export function UserMenu({ user }: { user: Author }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Account menu for ${user.name}`}
        onClick={() => setOpen((o) => !o)}
        className="rounded-full transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
      >
        <Avatar author={user} size="sm" ring />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 500, damping: 32 }}
            className="nb-card absolute right-0 top-12 z-40 w-56 origin-top-right overflow-hidden"
          >
            <div className="nb-ink px-3 py-2">
              <p className="nb-caption text-grey-300">Logged in as</p>
              <p className="truncate font-display text-base font-bold">{user.name}</p>
            </div>
            <Link
              role="menuitem"
              href="/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 border-b-2 border-ink px-3 py-2.5 font-mono text-xs font-bold uppercase tracking-wide hover:bg-grey-50"
            >
              <UserIcon className="size-4" /> Profile
            </Link>
            <form action={logout}>
              <button
                role="menuitem"
                type="submit"
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left font-mono text-xs font-bold uppercase tracking-wide hover:bg-ink hover:text-white"
              >
                <LogoutIcon className="size-4" /> Log out
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
