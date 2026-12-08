"use client";

import Link from "next/link";
import { useState } from "react";
import type { Author, ConversationWithUser } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchIcon } from "@/components/ui/Icons";
import { InboxList } from "./InboxList";
import { useCompose } from "./MessagesShell";
import { StartChatButton } from "./StartChatButton";

/** Search box plus either the conversation list or (after "+") everyone you can message. */
export function MessagesSidebar({
  conversations,
  people,
  me,
}: {
  conversations: ConversationWithUser[];
  people: Author[];
  me: string;
}) {
  const { composing } = useCompose();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const matches = (name: string) => name.toLowerCase().includes(q);

  const shownConversations = conversations.filter((c) => matches(c.other.name));
  const shownPeople = people.filter((p) => matches(p.name));
  const label = composing ? "Search people" : "Search conversations";

  return (
    <>
      <div className="border-b-2 border-grey-200 p-3">
        <label className="nb-input flex items-center gap-2 px-3.5">
          <SearchIcon className="size-4 shrink-0 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={label}
            aria-label={label}
            autoComplete="off"
            className="h-10 min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted focus:outline-none focus-visible:outline-none"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {composing ? (
          shownPeople.length > 0 ? (
            <ul className="flex flex-col">
              {shownPeople.map((p) => (
                <li key={p.id} className="flex items-center gap-3 border-b-2 border-grey-200 px-4 py-3">
                  <Link href={`/profile/${p.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
                    <Avatar author={p} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-sm font-bold group-hover:underline group-hover:decoration-2 group-hover:underline-offset-2">
                      {p.name}
                    </span>
                  </Link>
                  <StartChatButton userId={p.id} name={p.name} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState doodle="coffee" title={q ? "No one found" : "No one to message yet"} compact>
              {q ? `Nobody matches “${query.trim()}”.` : "Follow people to start a chat with them."}
            </EmptyState>
          )
        ) : shownConversations.length > 0 ? (
          <InboxList conversations={shownConversations} me={me} />
        ) : (
          <EmptyState doodle="coffee" title={q ? "No conversations found" : "No conversations yet"} compact>
            {q ? `Nobody matches “${query.trim()}”.` : "Tap + to pick someone and start chatting."}
          </EmptyState>
        )}
      </div>
    </>
  );
}
