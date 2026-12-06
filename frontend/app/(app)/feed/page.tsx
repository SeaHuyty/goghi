import { Suspense } from "react";
import { connection } from "next/server";
import { AudioProvider } from "@/components/audio/AudioProvider";
import { Composer } from "@/components/feed/Composer";
import { Feed } from "@/components/feed/Feed";
import { FeedSkeleton } from "@/components/feed/FeedSkeleton";
import { WelcomeToast } from "@/components/feed/WelcomeToast";
import { Suggestions } from "@/components/layout/Suggestions";
import { PageHeading } from "@/components/ui/PageHeading";
import { FEED_PAGE_SIZE, getFeed } from "@/lib/api/feed";
import { getCurrentUser } from "@/lib/api/session";

async function FeedLoader() {
  // The feed is user-specific and time-relative, so render per request, not at build time.
  await connection();
  const [me, posts] = await Promise.all([getCurrentUser(), getFeed()]);
  return (
    <div className="flex flex-col gap-6">
      {/* anchor for "New post" links elsewhere in the app */}
      <div id="compose" className="scroll-mt-28">
        <Composer user={me} />
      </div>
      {/* one audio player for the feed: music posts autoplay their preview as they scroll into view */}
      <AudioProvider>
        <Feed posts={posts} pageSize={FEED_PAGE_SIZE} viewerId={me.id} />
      </AudioProvider>
    </div>
  );
}

async function SuggestionsLoader() {
  await connection();
  return <Suggestions />;
}

export default function Home() {
  return (
    <>
      <main
        id="main"
        className="mx-auto flex w-full max-w-5xl flex-col items-center gap-10 px-4 pb-28 pt-6 sm:pb-16 lg:flex-row lg:items-start lg:justify-center lg:gap-8"
      >
        <div className="w-full max-w-xl">
          <PageHeading index="01" title="Feed" caption="Latest posts, newest first" />
          <Suspense fallback={<FeedSkeleton />}>
            <FeedLoader />
          </Suspense>
        </div>
        <Suspense fallback={null}>
          <SuggestionsLoader />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <WelcomeToast />
      </Suspense>
    </>
  );
}
