import { Suspense } from "react";
import { connection } from "next/server";
import { InboxSkeleton } from "@/components/messages/InboxSkeleton";
import { MessagesShell } from "@/components/messages/MessagesShell";
import { MessagesSidebar } from "@/components/messages/MessagesSidebar";
import { getContacts, getInbox } from "@/lib/api/messages";
import { getCurrentUserId } from "@/lib/api/session";

async function SidebarLoader() {
  await connection();
  const me = await getCurrentUserId();
  const [conversations, people] = await Promise.all([getInbox(me), getContacts(me)]);
  return <MessagesSidebar conversations={conversations} people={people} me={me} />;
}

/** Same frame as MessagesShell, shown until the current path (and so which pane to show) is known. */
function ShellSkeleton() {
  return (
    <div className="nb-card h-[calc(100svh-13rem)] min-h-[26rem] overflow-hidden sm:h-[calc(100svh-9rem)]">
      <InboxSkeleton />
    </div>
  );
}

/**
 * Messages: the conversation list stays on the left while the right pane shows the open chat
 * (/messages/[id]) or the empty "Your messages" panel (/messages). The layout persists between chats,
 * so the list keeps its scroll position and search.
 */
export default function MessagesLayout({ children }: LayoutProps<"/messages">) {
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:pb-6">
      <Suspense fallback={<ShellSkeleton />}>
        <MessagesShell
          sidebar={
            <Suspense fallback={<InboxSkeleton />}>
              <SidebarLoader />
            </Suspense>
          }
        >
          {children}
        </MessagesShell>
      </Suspense>
    </main>
  );
}
