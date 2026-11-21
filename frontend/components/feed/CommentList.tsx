import type { CommentWithAuthor } from "@/lib/types";
import { CommentItem } from "./CommentItem";

export function CommentList({ comments }: { comments: CommentWithAuthor[] }) {
  if (comments.length === 0) {
    return (
      <div className="py-8 text-center">
        <p className="font-semibold">No comments yet</p>
        <p className="mt-1 text-sm text-muted">Be the first to say something.</p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {comments.map((c) => (
        <CommentItem key={c.id} comment={c} />
      ))}
    </ul>
  );
}
