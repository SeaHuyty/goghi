import Link from "next/link";
import type { ConversationWithUser } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { TimeAgo } from "@/components/ui/TimeAgo";

export function InboxList({ conversations, me }: { conversations: ConversationWithUser[]; me: string }) {
  return (
    <ul className="flex flex-col gap-3">
      {conversations.map((c) => {
        const unread = c.unread_count > 0;
        const last = c.last_message;
        const preview = last ? `${last.sender_id === me ? "You: " : ""}${last.content}` : "No messages yet";
        return (
          <li
            key={c.id}
            className={`relative flex items-center gap-3 border-[length:var(--stroke)] border-ink bg-card py-2.5 pr-3 transition-transform focus-within:-translate-x-0.5 focus-within:-translate-y-0.5 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brut-sm motion-reduce:transition-none ${
              unread ? "border-l-[10px] pl-2 shadow-brut-sm" : "pl-3"
            }`}
          >
            <Link href={`/profile/${c.other.id}`} aria-label={`${c.other.name}’s profile`} className="relative z-10 shrink-0 rounded-full">
              <Avatar author={c.other} />
            </Link>
            <Link href={`/messages/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3 after:absolute after:inset-0 after:content-['']">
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
