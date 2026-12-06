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
  compactEmpty = false,
}: {
  comments: CommentWithAuthor[];
  /** A one-line empty state (the feed card's inline panel). */
  compactEmpty?: boolean;
  threads: ThreadState;
  onToggleReplies: (commentId: string) => void;
  onReply: (parentId: string, to: CommentWithAuthor) => void;
}) {
  if (comments.length === 0) {
    if (compactEmpty) return <p className="text-sm text-muted">No comments yet. Be the first to say something.</p>;
    return (
      <EmptyState doodle="reading" title="No comments yet" compact>
        Be the first to say something.
      </EmptyState>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {comments.map((c) => {
        const loaded = threads.replies[c.id];
        const count = Math.max(c.reply_count, loaded?.length ?? 0);
        const open = threads.open.has(c.id);
        const loading = threads.loading.has(c.id);
        return (
          <li key={c.id}>
            <CommentItem comment={c} onReply={(to) => onReply(c.id, to)} />

            {count > 0 && (
              <div className="ml-4 mt-1 border-l-[length:var(--stroke)] border-ink pl-7">
                <button
                  type="button"
                  onClick={() => onToggleReplies(c.id)}
                  disabled={loading}
                  aria-expanded={open}
                  className="flex items-center gap-2 py-1 font-mono text-[11px] font-bold uppercase tracking-wide hover:underline disabled:text-muted"
                >
                  <span aria-hidden>{open ? "−" : "+"}</span>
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
