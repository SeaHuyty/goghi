import { Suspense } from "react";
import { connection } from "next/server";
import { AudioProvider } from "@/components/audio/AudioProvider";
import { Composer } from "@/components/feed/Composer";
import { Feed } from "@/components/feed/Feed";
import { FeedSkeleton } from "@/components/feed/FeedSkeleton";
import { WelcomeToast } from "@/components/feed/WelcomeToast";
import { ShareCard, Suggestions } from "@/components/layout/Suggestions";
import { PageHeading } from "@/components/ui/PageHeading";
import { FEED_PAGE_SIZE, getFeed } from "@/lib/api/feed";
import { getCurrentUser } from "@/lib/api/session";

async function FeedLoader() {
  await connection();
  const [me, posts] = await Promise.all([getCurrentUser(), getFeed()]);
  return (
    <div className="flex flex-col gap-6">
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

/**
 * Three columns on wide screens: "Share a moment" | feed | who to follow. The feed stays in the middle and
 * both side columns stick under the header while the feed scrolls. Tablets and small laptops: feed + one
 * right column holding both cards. Phones: the feed alone (the tab bar's + makes a post).
 */
export default function Home() {
  return (
    <>
      <main
        id="main"
        className="mx-auto grid w-full max-w-6xl grid-cols-1 justify-center gap-8 px-4 pb-28 pt-6 sm:pb-16 md:grid-cols-[minmax(0,36rem)_15rem] lg:grid-cols-[minmax(0,36rem)_18rem] xl:grid-cols-[16rem_minmax(0,36rem)_16rem]"
      >
        <aside aria-label="Share" className="sticky top-24 hidden self-start xl:block">
          <ShareCard />
        </aside>
        <div className="mx-auto w-full max-w-xl min-w-0">
          <PageHeading index="01" title="Feed" caption="Latest posts, newest first" />
          <Suspense fallback={<FeedSkeleton />}>
            <FeedLoader />
          </Suspense>
        </div>
        <aside aria-label="Suggestions" className="mx-auto flex w-full max-w-xl flex-col gap-6 self-start md:sticky md:top-24">
          <Suspense fallback={null}>
            <SuggestionsLoader />
          </Suspense>
          {/* the left column holds it on wide screens */}
          <div className="hidden md:block xl:hidden">
            <ShareCard />
          </div>
        </aside>
      </main>
      <Suspense fallback={null}>
        <WelcomeToast />
      </Suspense>
    </>
  );
}
