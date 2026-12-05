import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { CommentsSection } from "@/components/feed/CommentsSection";
import { PostCard } from "@/components/feed/PostCard";
import { Header } from "@/components/layout/Header";
import { BackIcon } from "@/components/ui/Icons";
import { LoadingBar, Window } from "@/components/ui/Window";
import { getComments, getPostDetail } from "@/lib/api/feed";
import { ApiError } from "@/lib/api/http";

async function PostLoader({ params }: { params: PageProps<"/post/[id]">["params"] }) {
  const { id: postId } = await params;
  await connection();
  let post, comments;
  try {
    [post, comments] = await Promise.all([getPostDetail(postId), getComments(postId)]);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) notFound();
    throw e;
  }
  if (!post) notFound();

  return (
    <div className="flex flex-col gap-6">
      <PostCard post={post} detail />
      <Window title={`comments (${post.comment_count})`} tone="paper">
        <h2 className="sr-only">Comments</h2>
        <CommentsSection postId={postId} comments={comments} />
      </Window>
    </div>
  );
}

function PostSkeleton() {
  return (
    <Window title="opening post…" tone="yellow">
      <LoadingBar />
    </Window>
  );
}

export default function PostPage(props: PageProps<"/post/[id]">) {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-xl px-4 pb-28 pt-6 sm:pb-16">
        <Link href="/" className="nb-btn mb-5 px-3 py-1.5 text-sm">
          <BackIcon className="size-4" /> Back to feed
        </Link>
        <Suspense fallback={<PostSkeleton />}>
          <PostLoader params={props.params} />
        </Suspense>
      </main>
    </>
  );
}
