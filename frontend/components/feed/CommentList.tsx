import type { CommentWithAuthor } from "@/lib/types";
import { EmptyState } from "@/components/ui/EmptyState";
import { CommentItem } from "./CommentItem";

export type ThreadState = {
  replies: Record<string, CommentWithAuthor[]>;
  open: Set<string>;
  loading: Set<string>;
};

export function CommentList({
  comments,
  threads,
  onToggleReplies,
  onReply,
}: {
  comments: CommentWithAuthor[];
  threads: ThreadState;
  onToggleReplies: (commentId: string) => void;
  onReply: (parentId: string, to: CommentWithAuthor) => void;
}) {
  if (comments.length === 0) {
    return (
      <EmptyState doodle="reading" title="No comments yet" compact>
        Be the first to say something.
      </EmptyState>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {comments.map((c) => {
        const loaded = threads.replies[c.id];
        const count = Math.max(c.reply_count, loaded?.length ?? 0);
        const open = threads.open.has(c.id);
        const loading = threads.loading.has(c.id);
        return (
          <li key={c.id}>
            <CommentItem comment={c} onReply={(to) => onReply(c.id, to)} />

            {count > 0 && (
              <div className="ml-12 mt-1">
                <button
                  type="button"
                  onClick={() => onToggleReplies(c.id)}
                  disabled={loading}
                  aria-expanded={open}
                  className="flex items-center gap-2 py-1 text-xs font-bold text-muted transition-colors hover:text-foreground disabled:opacity-60"
                >
                  <span className="h-0.5 w-6 bg-ink" aria-hidden />
                  {loading ? "Loading…" : open ? "Hide replies" : `View ${count} ${count === 1 ? "reply" : "replies"}`}
                </button>

                {open && loaded && (
                  <ul className="mt-2 flex flex-col gap-3">
                    {loaded.map((r) => (
                      <li key={r.id}>
                        <CommentItem comment={r} onReply={(to) => onReply(c.id, to)} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
