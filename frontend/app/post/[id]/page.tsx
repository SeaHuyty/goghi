import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { CommentForm } from "@/components/feed/CommentForm";
import { CommentList } from "@/components/feed/CommentList";
import { Header } from "@/components/layout/Header";
import { getComments } from "@/lib/api/feed";
import { ApiError } from "@/lib/api/http";

async function CommentsLoader({ postId }: { postId: string }) {
  await connection();
  let comments;
  try {
    comments = await getComments(postId);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) notFound();
    throw e;
  }

  return (
    <div className="flex flex-col gap-5">
      <CommentList comments={comments} />
      <CommentForm postId={postId} />
    </div>
  );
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

export default async function CommentsPage(props: PageProps<"/post/[id]">) {
  const { id } = await props.params;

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
            <CommentsLoader postId={id} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
