import Link from "next/link";
import type { ConversationWithUser } from "@/lib/types";
import { timeAgo } from "@/lib/time";
import { Avatar } from "@/components/ui/Avatar";

export function InboxList({ conversations, me }: { conversations: ConversationWithUser[]; me: string }) {
  return (
    <ul className="-mx-2 flex flex-col">
      {conversations.map((c) => {
        const unread = c.unread_count > 0;
        const last = c.last_message;
        const preview = last ? `${last.sender_id === me ? "You: " : ""}${last.content}` : "No messages yet";
        return (
          <li key={c.id}>
            <Link
              href={`/messages/${c.id}`}
              className="flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-background"
            >
              <Avatar author={c.other} />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="flex items-baseline gap-2">
                  <p className={`truncate text-sm ${unread ? "font-bold" : "font-semibold"}`}>{c.other.name}</p>
                  <time dateTime={c.last_message_at} className="ml-auto shrink-0 text-xs text-muted">
                    {timeAgo(c.last_message_at)}
                  </time>
                </div>
                <p className={`mt-1 truncate text-sm ${unread ? "font-semibold text-foreground" : "text-muted"}`}>
                  {preview}
                </p>
              </div>
              {unread && (
                <span
                  className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-brand-ink"
                  aria-label={`${c.unread_count} unread`}
                >
                  {c.unread_count}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
