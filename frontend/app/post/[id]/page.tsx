import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { CommentsSection } from "@/components/feed/CommentsSection";
import { Header } from "@/components/layout/Header";
import { getComments } from "@/lib/api/feed";
import { ApiError } from "@/lib/api/http";

async function CommentsLoader({ params }: { params: PageProps<"/post/[id]">["params"] }) {
  const { id: postId } = await params;
  await connection();
  let comments;
  try {
    comments = await getComments(postId);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) notFound();
    throw e;
  }

  return <CommentsSection postId={postId} comments={comments} />;
}

function CommentsSkeleton() {
  return (
    <div className="animate-pulse space-y-3" aria-busy="true" aria-label="Loading comments">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-3">
          <div className="size-9 shrink-0 rounded-full bg-border" />
          <div className="h-16 flex-1 rounded-2xl bg-border" />
        </div>
      ))}
    </div>
  );
}

export default function CommentsPage(props: PageProps<"/post/[id]">) {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-6">
        <div className="rounded-[28px] bg-card p-5 shadow-card ring-1 ring-border">
          <div className="mb-4 flex items-center justify-between">
            <h1 className="text-base font-bold tracking-tight">Comments</h1>
            <Link href="/" className="text-sm font-semibold text-link hover:opacity-80">
              ← Back to feed
            </Link>
          </div>
          <Suspense fallback={<CommentsSkeleton />}>
            <CommentsLoader params={props.params} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
