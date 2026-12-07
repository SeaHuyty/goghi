import { Suspense } from "react";
import { connection } from "next/server";
import { Header } from "@/components/layout/Header";
import { MessagesBubble } from "@/components/layout/MessagesBubble";
import { MotionProviders } from "@/components/motion/Providers";
import { PostFlightProvider } from "@/components/feed/PostFlight";
import { listConversations } from "@/lib/api/messages";
import { getCurrentUserId } from "@/lib/api/session";

async function MessagesBubbleLoader() {
  await connection();
  let unread = 0;
  try {
    const conversations = await listConversations(await getCurrentUserId());
    unread = conversations.reduce((sum, c) => sum + (c.unread_count ?? 0), 0);
  } catch {
    // message-service down: still show the shortcut, without a count
  }
  return <MessagesBubble unread={unread} />;
}

/**
 * Logged-in area: header, smooth scrolling, motion settings, and the bottom-right corner dock
 * (Messages bubble + the toast that follows a new post).
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <MotionProviders>
      <PostFlightProvider
        dock={
          <Suspense fallback={null}>
            <MessagesBubbleLoader />
          </Suspense>
        }
      >
        <Header />
        {children}
      </PostFlightProvider>
    </MotionProviders>
  );
}
