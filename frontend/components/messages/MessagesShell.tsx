"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { CloseIcon, PlusIcon, SendIcon } from "@/components/ui/Icons";

type Compose = {
  /** The sidebar shows everyone you can message instead of your conversations. */
  composing: boolean;
  start: () => void;
};

const ComposeContext = createContext<Compose | null>(null);

export function useCompose(): Compose {
  const ctx = useContext(ComposeContext);
  if (!ctx) throw new Error("useCompose must be used inside <MessagesShell>");
  return ctx;
}

/**
 * Two panes under the header, as wide as the header: the conversation list on the left, the open chat (or
 * the empty "Your messages" panel) on the right. Phones show one pane at a time: the list at /messages,
 * the chat at /messages/[id].
 */
export function MessagesShell({ sidebar, children }: { sidebar: ReactNode; children: ReactNode }) {
  const pathname = usePathname() ?? "/messages";
  const chatOpen = pathname.startsWith("/messages/");

  // Remember where "new message" was opened: picking someone (or any other navigation) changes the path and closes it.
  const [composeAt, setComposeAt] = useState<string | null>(null);
  const composing = composeAt === pathname;

  return (
    <ComposeContext.Provider value={{ composing, start: () => setComposeAt(pathname) }}>
      <div className="nb-card flex h-[calc(100svh-13rem)] min-h-[26rem] overflow-hidden sm:h-[calc(100svh-9rem)]">
        <aside
          aria-label="Conversations"
          className={`${chatOpen ? "hidden md:flex" : "flex"} w-full min-w-0 flex-col md:w-80 md:shrink-0 md:border-r-[length:var(--stroke)] md:border-ink lg:w-96`}
        >
          <div className="flex items-center justify-between gap-3 border-b-[length:var(--stroke)] border-ink px-4 py-3">
            <h2 className="text-2xl leading-none">{composing ? "New message" : "Messages"}</h2>
            <button
              type="button"
              onClick={() => setComposeAt(composing ? null : pathname)}
              aria-label={composing ? "Back to conversations" : "New message"}
              aria-pressed={composing}
              className="nb-btn size-9"
            >
              {composing ? <CloseIcon /> : <PlusIcon />}
            </button>
          </div>
          {sidebar}
        </aside>
        <section aria-label="Chat" className={`${chatOpen ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
          {children}
        </section>
      </div>
    </ComposeContext.Provider>
  );
}

/** The empty right pane: nothing is open yet. "Send message" opens the people list in the sidebar. */
export function MessagesEmpty() {
  const { start } = useCompose();
  return (
    <div className="grid flex-1 place-items-center p-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <span className="grid size-24 place-items-center rounded-full border-[length:var(--stroke)] border-ink shadow-brut-sm">
          <SendIcon className="size-10" />
        </span>
        <h1 className="text-xl">Your messages</h1>
        <p className="max-w-xs text-sm text-muted">Send private messages to a friend.</p>
        <button type="button" onClick={start} className="nb-btn nb-btn-primary px-4 py-2 text-xs">
          Send message
        </button>
      </div>
    </div>
  );
}
