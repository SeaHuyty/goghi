"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ConversationWithUser, Message } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { BackIcon, CloseIcon, SendIcon } from "@/components/ui/Icons";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { ChatThread } from "./ChatThread";

const POLL_MS = 15000;

type Inbox = { me: string; conversations: ConversationWithUser[] };
type Open = { id: string; messages: Message[] };

const ExpandIcon = ({ className = "size-4" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
  </svg>
);

/**
 * A small Messages pill pinned to the bottom-right of every signed-in page, like Instagram's.
 * It opens a compact inbox and chat; the expand button goes to the full-screen /messages page.
 * Phones already have Messages in the tab bar, so the dock is hidden there.
 */
export function MessageDock() {
  const pathname = usePathname();
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState<Open | null>(null);
  const [loadingThread, setLoadingThread] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLButtonElement>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/conversations", { cache: "no-store" });
      if (res.ok) setInbox(await res.json());
    } catch {
      /* offline: keep what we have */
    }
  }, []);

  useEffect(() => {
    // refresh only sets state after the fetch resolves, never synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    const t = setInterval(() => {
      if (!document.hidden) void refresh();
    }, POLL_MS);
    return () => clearInterval(t);
  }, [refresh]);

  // Escape closes the panel and returns focus to the pill.
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpanded(false);
        pill.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [expanded]);

  async function openThread(id: string) {
    setLoadingThread(true);
    try {
      // This route also marks the conversation as read.
      const res = await fetch(`/api/conversations/${id}/messages`, { cache: "no-store" });
      if (res.ok) {
        setOpen({ id, messages: await res.json() });
        setInbox((cur) =>
          cur && { ...cur, conversations: cur.conversations.map((c) => (c.id === id ? { ...c, unread_count: 0 } : c)) },
        );
      }
    } finally {
      setLoadingThread(false);
    }
  }

  // The full-screen pages already are the inbox.
  if (!inbox || pathname.startsWith("/messages")) return null;

  const conversations = inbox.conversations;
  const unread = conversations.reduce((n, c) => n + c.unread_count, 0);
  const current = open && conversations.find((c) => c.id === open.id);
  const fullHref = open ? `/messages/${open.id}` : "/messages";

  return (
    <div className="fixed bottom-4 right-4 z-40 hidden flex-col items-end gap-3 sm:flex">
      {expanded && (
        <div
          ref={panel}
          role="dialog"
          aria-label="Messages"
          className="nb-card flex h-[min(32rem,calc(100svh-8rem))] w-80 flex-col overflow-hidden"
        >
          <div className="nb-ink on-ink flex items-center gap-2 border-b-[length:var(--stroke)] border-ink px-3 py-2.5">
            {open && current ? (
              <>
                <button type="button" onClick={() => setOpen(null)} aria-label="Back to messages" className="nb-btn size-8 shrink-0">
                  <BackIcon className="size-4" />
                </button>
                <Link href={`/profile/${current.other.id}`} className="flex min-w-0 flex-1 items-center gap-2 hover:underline">
                  <Avatar author={current.other} size="sm" />
                  <span className="truncate text-sm font-bold">{current.other.name}</span>
                </Link>
              </>
            ) : (
              <span className="flex-1 font-display text-lg font-bold uppercase">Messages</span>
            )}
            <Link href={fullHref} aria-label="Open in full screen" title="Open in full screen" className="nb-btn size-8 shrink-0">
              <ExpandIcon />
            </Link>
            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                pill.current?.focus();
              }}
              aria-label="Close messages"
              className="nb-btn size-8 shrink-0"
            >
              <CloseIcon className="size-4" />
            </button>
          </div>

          {open && current ? (
            // key: a different conversation gets a fresh thread (state and polling).
            <ChatThread key={open.id} conversationId={open.id} me={inbox.me} other={current.other} initialMessages={open.messages} />
          ) : (
            <div className="flex-1 overflow-y-auto">
              {conversations.length === 0 ? (
                <p className="p-5 text-center text-sm text-muted">
                  No conversations yet.{" "}
                  <Link href="/messages" className="font-bold underline underline-offset-2">
                    Start one
                  </Link>
                </p>
              ) : (
                <ul aria-busy={loadingThread}>
                  {conversations.map((c) => {
                    const hasUnread = c.unread_count > 0;
                    const last = c.last_message;
                    const preview = last ? `${last.sender_id === inbox.me ? "You: " : ""}${last.content}` : "No messages yet";
                    return (
                      <li key={c.id} className="border-b-2 border-dashed border-grey-200 last:border-b-0">
                        <button
                          type="button"
                          onClick={() => openThread(c.id)}
                          className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-grey-50 focus-visible:bg-grey-50"
                        >
                          <Avatar author={c.other} size="sm" />
                          <span className="min-w-0 flex-1 leading-tight">
                            <span className="flex items-baseline gap-2">
                              <span className={`truncate text-sm ${hasUnread ? "font-bold" : "font-semibold"}`}>{c.other.name}</span>
                              <TimeAgo iso={c.last_message_at} short className="ml-auto shrink-0 text-[11px] text-muted" />
                            </span>
                            <span className={`mt-0.5 block truncate text-xs ${hasUnread ? "font-semibold text-ink" : "text-muted"}`}>{preview}</span>
                          </span>
                          {hasUnread && (
                            <span className="nb-ink grid h-5 min-w-5 shrink-0 place-items-center rounded-full px-1 font-mono text-[10px] font-bold">
                              {c.unread_count}
                              <span className="sr-only"> unread</span>
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      <button
        ref={pill}
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="nb-card flex items-center gap-3 rounded-full py-2 pl-4 pr-2.5 shadow-brut-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 motion-reduce:transition-none"
      >
        <span className="relative">
          <SendIcon className="size-6" />
          {unread > 0 && (
            <span className="nb-ink absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full px-1 font-mono text-[10px] font-bold">
              {unread > 99 ? "99+" : unread}
              <span className="sr-only"> unread</span>
            </span>
          )}
        </span>
        <span className="text-sm font-bold">Messages</span>
        {conversations.length > 0 && (
          <span className="flex -space-x-2.5" aria-hidden>
            {conversations.slice(0, 3).map((c) => (
              <span key={c.id} className="rounded-full ring-2 ring-white">
                <Avatar author={c.other} size="xs" />
              </span>
            ))}
          </span>
        )}
      </button>
    </div>
  );
}
