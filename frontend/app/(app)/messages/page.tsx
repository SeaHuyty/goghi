import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { InboxList } from "@/components/messages/InboxList";
import { StartChatButton } from "@/components/messages/StartChatButton";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pill } from "@/components/ui/Label";
import { PageHeading } from "@/components/ui/PageHeading";
import { PlusIcon } from "@/components/ui/Icons";
import { Window } from "@/components/ui/Window";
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
        <EmptyState doodle="coffee" title="No conversations yet" compact>
          {newPeople.length > 0 ? "Pick someone below to start chatting." : "Follow people to start a chat with them."}
        </EmptyState>
      )}

      {newPeople.length > 0 && (
        <section aria-labelledby="start-chat" className="border-t-[length:var(--stroke)] border-dashed border-ink pt-5">
          <h2 id="start-chat" className="mb-3">
            <Pill icon={<PlusIcon className="size-3.5" />}>Start a new chat</Pill>
          </h2>
          <ul className="flex flex-col gap-3">
            {newPeople.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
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
        </section>
      )}
    </div>
  );
}

function InboxSkeleton() {
  return (
    <ul className="space-y-4" aria-busy="true" aria-label="Loading conversations">
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex items-center gap-3">
          <div className="nb-skeleton size-11 shrink-0 rounded-full" aria-hidden />
          <div className="flex-1 space-y-2">
            <div className="nb-skeleton h-3.5 w-1/3" />
            <div className="nb-skeleton h-3.5 w-2/3" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function MessagesPage() {
  return (
    <>
      <main id="main" className="mx-auto w-full max-w-xl px-4 pb-28 pt-6 sm:pb-16">
        <PageHeading index="02" title="Messages" caption="Private, one to one" />
        <Window title="inbox">
          <Suspense fallback={<InboxSkeleton />}>
            <InboxLoader />
          </Suspense>
        </Window>
      </main>
    </>
  );
}
