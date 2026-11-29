import { Suspense } from "react";
import { connection } from "next/server";
import { Header } from "@/components/layout/Header";
import { InboxList } from "@/components/messages/InboxList";
import { StartChatButton } from "@/components/messages/StartChatButton";
import { Avatar } from "@/components/ui/Avatar";
import { getContacts, getInbox } from "@/lib/api/messages";
import { getCurrentUserId } from "@/lib/api/session";

async function InboxLoader() {
  await connection();
  const me = await getCurrentUserId();
  const [inbox, contacts] = await Promise.all([getInbox(me), getContacts(me)]);
  const chatting = new Set(inbox.map((c) => c.other_user_id));
  const newPeople = contacts.filter((p) => !chatting.has(p.id));

  return (
    <div className="flex flex-col gap-6">
      {inbox.length > 0 ? (
        <InboxList conversations={inbox} me={me} />
      ) : (
        <div className="py-6 text-center">
          <p className="font-semibold">No conversations yet</p>
          <p className="mt-1 text-sm text-muted">Start one with someone you follow.</p>
        </div>
      )}

      {newPeople.length > 0 && (
        <section aria-label="Start a chat">
          <h2 className="mb-3 text-sm font-bold tracking-tight text-muted">Start a chat</h2>
          <ul className="flex flex-col gap-3">
            {newPeople.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <Avatar author={p} size="sm" />
                <p className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</p>
                <StartChatButton userId={p.id} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function InboxSkeleton() {
  return (
    <ul className="animate-pulse space-y-4" aria-busy="true" aria-label="Loading conversations">
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex items-center gap-3">
          <div className="size-11 shrink-0 rounded-full bg-border" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 rounded-full bg-border" />
            <div className="h-3 w-2/3 rounded-full bg-border" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function MessagesPage() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-6">
        <div className="rounded-[28px] bg-card p-5 shadow-card ring-1 ring-border">
          <h1 className="mb-4 text-base font-bold tracking-tight">Messages</h1>
          <Suspense fallback={<InboxSkeleton />}>
            <InboxLoader />
          </Suspense>
        </div>
      </main>
    </>
  );
}
