import type { CommentWithAuthor } from "@/lib/types";
import { timeAgo } from "@/lib/time";
import { Avatar } from "@/components/ui/Avatar";

export function CommentItem({ comment }: { comment: CommentWithAuthor }) {
  return (
    <li className="flex items-start gap-3">
      <Avatar author={comment.author} size="sm" />
      <div className="min-w-0 flex-1 rounded-2xl bg-background px-4 py-2.5">
        <div className="flex items-baseline gap-2 leading-tight">
          <p className="truncate text-sm font-semibold">{comment.author.name}</p>
          <time dateTime={comment.created_at} className="shrink-0 text-xs text-muted">
            {timeAgo(comment.created_at)}
          </time>
        </div>
        <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed">{comment.content}</p>
      </div>
    </li>
  );
}
