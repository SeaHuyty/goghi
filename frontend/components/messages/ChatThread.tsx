"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Author, Message } from "@/lib/types";
import { sendMessage } from "@/lib/api/actions";
import { Avatar } from "@/components/ui/Avatar";
import { SendIcon } from "@/components/ui/Icons";

const POLL_MS = 3000;

type ChatMessage = Message & { status?: "sending" | "failed" };

const isTemp = (m: ChatMessage) => m.id.startsWith("temp-");

function normalize(list: ChatMessage[]): ChatMessage[] {
  const seen = new Set<string>();
  const real = list
    .filter((m) => !isTemp(m) && !seen.has(m.id) && seen.add(m.id))
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id));
  return [...real, ...list.filter(isTemp)];
}

const dayKey = (iso: string) => new Date(iso).toDateString();

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}

const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export function ChatThread({
  conversationId,
  me,
  other,
  initialMessages,
}: {
  conversationId: string;
  me: string;
  other: Author;
  initialMessages: Message[];
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [text, setText] = useState("");
  const latest = useRef(messages);
  const sending = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);

  useEffect(() => {
    latest.current = messages;
  }, [messages]);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    async function tick() {
      if (!document.hidden && sending.current === 0) {
        const lastReal = latest.current.findLast((m) => !isTemp(m));
        const query = lastReal ? `?after=${lastReal.id}` : "";
        try {
          const res = await fetch(`/api/conversations/${conversationId}/messages${query}`, { cache: "no-store" });
          if (res.ok) {
            const fresh: Message[] = await res.json();
            if (!stopped && fresh.length) setMessages((cur) => normalize([...cur, ...fresh]));
          }
        } catch {
          // offline or server restarting: try again next tick
        }
      }
      if (!stopped) timer = setTimeout(tick, POLL_MS);
    }

    timer = setTimeout(tick, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [conversationId]);

  useLayoutEffect(() => {
    const el = listRef.current;
    if (el && atBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  async function deliver(content: string) {
    const temp: ChatMessage = {
      id: `temp-${crypto.randomUUID()}`,
      conversation_id: conversationId,
      sender_id: me,
      content,
      created_at: new Date().toISOString(),
      read_at: null,
      status: "sending",
    };
    atBottom.current = true;
    setMessages((cur) => [...cur, temp]);
    sending.current++;
    try {
      const saved = await sendMessage(conversationId, content);
      setMessages((cur) => normalize([...cur.filter((m) => m.id !== temp.id), saved]));
    } catch {
      setMessages((cur) => cur.map((m) => (m.id === temp.id ? { ...m, status: "failed" } : m)));
    } finally {
      sending.current--;
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;
    setText("");
    deliver(content);
  }

  function retry(m: ChatMessage) {
    setMessages((cur) => cur.filter((x) => x.id !== m.id));
    deliver(m.content);
  }

  return (
    <>
      <div
        ref={listRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="flex-1 overflow-y-auto px-4 py-4 sm:px-5"
        aria-live="polite"
      >
        {messages.length === 0 ? (
          <div className="grid h-full place-items-center text-center">
            <div>
              <Avatar author={other} size="xl" />
              <p className="mt-3 font-semibold">Say hi to {other.name}</p>
              <p className="mt-1 text-sm text-muted">Messages are only visible to the two of you.</p>
            </div>
          </div>
        ) : (
          <ol className="flex flex-col gap-1">
            {messages.map((m, i) => {
              const prev = messages[i - 1];
              const next = messages[i + 1];
              const mine = m.sender_id === me;
              const newDay = !prev || dayKey(prev.created_at) !== dayKey(m.created_at);
              const lastInRun = !next || next.sender_id !== m.sender_id || dayKey(next.created_at) !== dayKey(m.created_at);
              return (
                <li key={m.id} className="flex flex-col">
                  {newDay && (
                    <p className="my-3 text-center text-xs font-medium text-muted" suppressHydrationWarning>
                      {dayLabel(m.created_at)}
                    </p>
                  )}
                  <div className={`flex items-end gap-2 ${mine ? "justify-end" : ""}`}>
                    {!mine && (
                      <span className={lastInRun ? "" : "invisible"}>
                        <Avatar author={other} size="sm" />
                      </span>
                    )}
                    <div
                      className={`max-w-[78%] whitespace-pre-line break-words rounded-3xl px-4 py-2 text-sm leading-relaxed ${
                        mine ? "bg-brand text-brand-ink" : "bg-background ring-1 ring-border"
                      } ${mine && lastInRun ? "rounded-br-md" : ""} ${!mine && lastInRun ? "rounded-bl-md" : ""} ${
                        m.status === "sending" ? "opacity-60" : ""
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                  {m.status === "failed" ? (
                    <button
                      type="button"
                      onClick={() => retry(m)}
                      className="mt-1 self-end text-xs font-semibold text-red-600 hover:underline"
                    >
                      Not sent. Tap to retry
                    </button>
                  ) : (
                    lastInRun && (
                      <time
                        dateTime={m.created_at}
                        className={`mb-2 mt-1 text-[11px] text-muted ${mine ? "self-end pr-1" : "pl-11"}`}
                        suppressHydrationWarning
                      >
                        {m.status === "sending" ? "Sending…" : clock(m.created_at)}
                      </time>
                    )
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <form onSubmit={onSubmit} className="border-t border-border p-3">
        <div className="flex items-center gap-2 rounded-full bg-background pl-4 pr-1.5 ring-1 ring-transparent transition-shadow focus-within:bg-card focus-within:ring-foreground/40">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Message ${other.name}…`}
            aria-label={`Message ${other.name}`}
            maxLength={2000}
            autoComplete="off"
            className="h-11 min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted focus:outline-none focus-visible:outline-none"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="Send"
            className="grid size-9 place-items-center rounded-full bg-foreground text-background transition-opacity hover:opacity-80 disabled:opacity-25"
          >
            <SendIcon className="size-4" />
          </button>
        </div>
      </form>
    </>
  );
}
