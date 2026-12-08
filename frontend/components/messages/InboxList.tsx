"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ConversationWithUser } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { TimeAgo } from "@/components/ui/TimeAgo";

/** The conversation list. The open chat is highlighted, and counts as read (opening it marks it read on the server). */
export function InboxList({ conversations, me }: { conversations: ConversationWithUser[]; me: string }) {
  const pathname = usePathname();
  const activeId = pathname?.startsWith("/messages/") ? pathname.split("/")[2] : null;

  return (
    <ul className="flex flex-col">
      {conversations.map((c) => {
        const active = c.id === activeId;
        const unread = c.unread_count > 0 && !active;
        const last = c.last_message;
        const preview = last ? `${last.sender_id === me ? "You: " : ""}${last.content}` : "No messages yet";
        return (
          <li
            key={c.id}
            className={`relative flex items-center gap-3 border-b-2 border-grey-200 py-3 pr-4 transition-colors hover:bg-grey-50 focus-within:bg-grey-50 motion-reduce:transition-none ${
              active ? "bg-grey-200 hover:bg-grey-200" : ""
            } ${unread || active ? "border-l-[6px] border-l-ink pl-3" : "pl-[1.125rem]"}`}
          >
            <Link href={`/profile/${c.other.id}`} aria-label={`${c.other.name}’s profile`} className="relative z-10 shrink-0 rounded-full">
              <Avatar author={c.other} />
            </Link>
            <Link
              href={`/messages/${c.id}`}
              aria-current={active ? "page" : undefined}
              className="flex min-w-0 flex-1 items-center gap-3 after:absolute after:inset-0 after:content-['']"
            >
              <div className="min-w-0 flex-1 leading-tight">
                <div className="flex items-baseline gap-2">
                  <p className={`truncate text-sm ${unread ? "font-bold" : "font-semibold"}`}>{c.other.name}</p>
                  <TimeAgo iso={c.last_message_at} short className="ml-auto shrink-0 text-xs text-muted" />
                </div>
                <p className={`mt-1 truncate text-sm ${unread ? "font-semibold text-ink" : "text-muted"}`}>{preview}</p>
              </div>
              {unread && (
                <span className="nb-ink grid h-6 min-w-6 shrink-0 place-items-center rounded-full px-1.5 font-mono text-[11px] font-bold">
                  {c.unread_count}
                  <span className="sr-only"> unread</span>
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
