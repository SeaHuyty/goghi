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
      <div className="flex items-center gap-3 border-b border-border px-3 py-3">
        <Link
          href="/messages"
          aria-label="Back to messages"
          className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-background hover:text-foreground"
        >
          <BackIcon />
        </Link>
        <Avatar author={other} size="sm" />
        <h1 className="truncate text-base font-bold tracking-tight">{other.name}</h1>
      </div>
      <ChatThread conversationId={id} me={me} other={other} initialMessages={messages} />
    </>
  );
}

function ThreadSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-4 p-5" aria-busy="true" aria-label="Loading conversation">
      <div className="flex items-center gap-3">
        <div className="size-9 rounded-full bg-border" />
        <div className="h-3 w-32 rounded-full bg-border" />
      </div>
      <div className="h-10 w-2/3 rounded-3xl bg-border" />
      <div className="h-10 w-1/2 self-end rounded-3xl bg-border" />
      <div className="h-10 w-3/5 rounded-3xl bg-border" />
    </div>
  );
}

export default function ConversationPage(props: PageProps<"/messages/[id]">) {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-xl px-4 pb-6 pt-6">
        <div className="flex h-[calc(100svh-8rem)] min-h-[26rem] flex-col overflow-hidden rounded-[28px] bg-card shadow-card ring-1 ring-border">
          <Suspense fallback={<ThreadSkeleton />}>
            <ThreadLoader params={props.params} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
