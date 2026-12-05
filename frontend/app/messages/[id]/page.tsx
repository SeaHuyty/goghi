import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { ChatThread } from "@/components/messages/ChatThread";
import { Avatar } from "@/components/ui/Avatar";
import { BackIcon } from "@/components/ui/Icons";
import { getConversation, listMessages, markRead } from "@/lib/api/messages";
import { getCurrentUserId } from "@/lib/api/session";
import { getUser, toAuthor } from "@/lib/api/users";

// params is awaited inside <Suspense> so the page shell can still prerender.
async function ThreadLoader({ params }: { params: PageProps<"/messages/[id]">["params"] }) {
  const { id } = await params;
  await connection();
  const me = await getCurrentUserId();

  const conversation = await getConversation(id, me);
  if (!conversation) notFound();

  const [user, messages] = await Promise.all([getUser(conversation.other_user_id), listMessages(id, me)]);
  if (conversation.unread_count > 0) await markRead(id, me);
  const other = user ? toAuthor(user) : { id: conversation.other_user_id, name: "Unknown user", image_url: null };

  return (
    <>
      <div className="flex items-center gap-3 border-b-[length:var(--stroke)] border-ink bg-retro-cyan px-3 py-3">
        <Link
          href="/messages"
          aria-label="Back to messages"
          className="nb-btn size-9"
        >
          <BackIcon />
        </Link>
        <Avatar author={other} size="sm" />
        <h1 className="truncate text-lg">{other.name}</h1>
      </div>
      <ChatThread conversationId={id} me={me} other={other} initialMessages={messages} />
    </>
  );
}

function ThreadSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-5" aria-busy="true" aria-label="Loading conversation">
      <div className="flex items-center gap-3">
        <div className="nb-skeleton size-9 rounded-full" />
        <div className="nb-skeleton h-4 w-32" />
      </div>
      <div className="nb-skeleton h-10 w-2/3" />
      <div className="nb-skeleton h-10 w-1/2 self-end" />
      <div className="nb-skeleton h-10 w-3/5" />
    </div>
  );
}

export default function ConversationPage(props: PageProps<"/messages/[id]">) {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-xl px-4 pb-28 pt-6 sm:pb-6">
        <div className="nb-card flex h-[calc(100svh-14rem)] min-h-[26rem] flex-col overflow-hidden sm:h-[calc(100svh-8rem)]">
          <Suspense fallback={<ThreadSkeleton />}>
            <ThreadLoader params={props.params} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
