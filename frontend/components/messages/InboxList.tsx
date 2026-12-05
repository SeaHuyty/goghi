import Link from "next/link";
import type { ConversationWithUser } from "@/lib/types";
import { timeAgo } from "@/lib/time";
import { Avatar } from "@/components/ui/Avatar";

export function InboxList({ conversations, me }: { conversations: ConversationWithUser[]; me: string }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {conversations.map((c) => {
        const unread = c.unread_count > 0;
        const last = c.last_message;
        const preview = last ? `${last.sender_id === me ? "You: " : ""}${last.content}` : "No messages yet";
        return (
          <li key={c.id}>
            <Link
              href={`/messages/${c.id}`}
              className={`flex items-center gap-3 rounded-xl border-[length:var(--stroke)] border-ink px-3 py-2.5 transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brut-sm ${unread ? "bg-retro-yellow/40" : "bg-card"}`}
            >
              <Avatar author={c.other} />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="flex items-baseline gap-2">
                  <p className={`truncate text-sm ${unread ? "font-bold" : "font-semibold"}`}>{c.other.name}</p>
                  <time dateTime={c.last_message_at} className="ml-auto shrink-0 font-mono text-xs text-muted" suppressHydrationWarning>
                    {timeAgo(c.last_message_at)}
                  </time>
                </div>
                <p className={`mt-1 truncate text-sm ${unread ? "font-semibold text-foreground" : "text-muted"}`}>
                  {preview}
                </p>
              </div>
              {unread && (
                <span
                  className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-retro-pink px-1.5 font-mono text-[11px] font-bold"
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
