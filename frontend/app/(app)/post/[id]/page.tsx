import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { AudioProvider } from "@/components/audio/AudioProvider";
import { CommentsSection } from "@/components/feed/CommentsSection";
import { PostCard } from "@/components/feed/PostCard";
import { isPlainRepost } from "@/components/feed/post-kind";
import { BackIcon } from "@/components/ui/Icons";
import { LoadingBar, Window } from "@/components/ui/Window";
import { getComments, getPostDetail } from "@/lib/api/feed";
import { ApiError } from "@/lib/api/http";
import { getCurrentUserId } from "@/lib/api/session";

async function PostLoader({ params }: { params: PageProps<"/post/[id]">["params"] }) {
  const { id: postId } = await params;
  await connection();
  let post, comments, me;
  try {
    [post, comments, me] = await Promise.all([getPostDetail(postId), getComments(postId), getCurrentUserId()]);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) notFound();
    throw e;
  }
  if (!post) notFound();
  // A plain repost has no comments of its own: open the post it shares.
  if (isPlainRepost(post) && post.original) redirect(`/post/${post.original.id}`);

  return (
    <div className="flex flex-col gap-6">
      <AudioProvider>
        <PostCard post={post} viewerId={me} detail />
      </AudioProvider>
      <Window id="comments" title={`comments · ${post.comment_count}`} code={post.id} className="scroll-mt-28">
        <h2 className="sr-only">Comments</h2>
        <CommentsSection postId={postId} comments={comments} />
      </Window>
    </div>
  );
}

function PostSkeleton() {
  return (
    <Window title="opening post" code="loading">
      <LoadingBar label="Opening post" />
    </Window>
  );
}

export default function PostPage(props: PageProps<"/post/[id]">) {
  return (
    <>
      <main id="main" className="mx-auto w-full max-w-xl px-4 pb-28 pt-6 sm:pb-16">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-3">
          <Link href="/feed" className="nb-btn px-3 py-1.5 text-xs">
            <BackIcon className="size-4" /> Feed
          </Link>
          <span className="nb-caption font-bold text-muted" aria-current="page">
            / Post
          </span>
          <span className="h-[3px] flex-1 bg-ink" aria-hidden />
        </nav>
        <Suspense fallback={<PostSkeleton />}>
          <PostLoader params={props.params} />
        </Suspense>
      </main>
    </>
  );
}
