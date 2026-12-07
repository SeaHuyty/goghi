"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { SendIcon } from "@/components/ui/Icons";

/**
 * Bottom-right Messages shortcut (tablet and up; phones have it in the tab bar). It lives in the corner
 * dock above the post toast, so a new toast pushes it up. Hidden in the inbox itself.
 */
export function MessagesBubble({ unread }: { unread: number }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/messages")) return null;
  return (
    <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} className="hidden sm:block">
      <Link
        href="/messages"
        className="nb-btn nb-btn-ink relative gap-2 rounded-full px-4 py-2.5 text-xs"
        aria-label={unread > 0 ? `Messages, ${unread} unread` : "Messages"}
      >
        <SendIcon className="size-4" />
        Messages
        {unread > 0 && (
          <span className="-mr-1 grid min-w-5 place-items-center rounded-full bg-white px-1 font-mono text-[10px] leading-5 text-ink">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Link>
    </motion.div>
  );
}
