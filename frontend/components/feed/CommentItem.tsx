import type { CommentWithAuthor } from "@/lib/types";
import { timeAgo } from "@/lib/time";
import { Avatar } from "@/components/ui/Avatar";


function Content({ text }: { text: string }) {
  const m = text.match(/^(@\S+)([\s\S]*)$/);
  if (!m) return <>{text}</>;
  return (
    <>
      <span className="font-semibold text-link">{m[1]}</span>
      {m[2]}
    </>
  );
}

export function CommentItem({
  comment,
  onReply,
}: {
  comment: CommentWithAuthor;
  onReply?: (comment: CommentWithAuthor) => void;
}) {
  return (
    <div className="flex items-start gap-3">
      <Avatar author={comment.author} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="rounded-xl border-2 border-ink bg-paper px-3.5 py-2.5">
          <div className="flex items-baseline gap-2 leading-tight">
            <p className="truncate text-sm font-bold">{comment.author.name}</p>
            <time dateTime={comment.created_at} className="shrink-0 font-mono text-xs text-muted" suppressHydrationWarning>
              {timeAgo(comment.created_at)}
            </time>
          </div>
          <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed">
            <Content text={comment.content} />
          </p>
        </div>
        {onReply && (
          <button
            type="button"
            onClick={() => onReply(comment)}
            className="ml-3 mt-1 text-xs font-bold text-muted underline-offset-2 transition-colors hover:text-foreground hover:underline"
          >
            Reply
          </button>
        )}
      </div>
    </div>
  );
}
