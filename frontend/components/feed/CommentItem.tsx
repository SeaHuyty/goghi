import type { CommentWithAuthor } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { TimeAgo } from "@/components/ui/TimeAgo";

function Content({ text }: { text: string }) {
  const m = text.match(/^(@\S+)([\s\S]*)$/);
  if (!m) return <>{text}</>;
  return (
    <>
      <span className="bg-ink px-1 font-mono text-[0.8125rem] font-bold text-white">{m[1]}</span>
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
        <div className="border-2 border-ink bg-card px-3.5 py-2.5 shadow-brut-sm">
          <div className="flex items-baseline gap-2 leading-tight">
            <p className="truncate text-sm font-bold">{comment.author.name}</p>
            <TimeAgo iso={comment.created_at} className="shrink-0 text-xs text-muted" />
          </div>
          <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed">
            <Content text={comment.content} />
          </p>
        </div>
        {onReply && (
          <button
            type="button"
            onClick={() => onReply(comment)}
            aria-label={`Reply to ${comment.author.name}`}
            className="ml-1 mt-1.5 px-1 font-mono text-[11px] font-bold uppercase tracking-wide text-muted underline-offset-2 hover:text-ink hover:underline"
          >
            ↳ Reply
          </button>
        )}
      </div>
    </div>
  );
}
