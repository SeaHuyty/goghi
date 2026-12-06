"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { markNotificationsRead } from "@/lib/api/actions";
import type { NotificationWithActor } from "@/lib/types";

const text: Record<NotificationWithActor["type"], string> = {
  "post.liked": "liked your post",
  "post.commented": "commented on your post",
  "comment.replied": "replied to your comment",
  "user.followed": "started following you",
  "post.reposted": "reposted your post",
};

function href(n: NotificationWithActor): string | null {
  if (!n.post_id) return null;
  return n.comment_id ? `/post/${n.post_id}#comments` : `/post/${n.post_id}`;
}

export function NotificationList({ notifications }: { notifications: NotificationWithActor[] }) {
  const hasUnread = notifications.some((n) => !n.read_at);

  useEffect(() => {
    if (hasUnread) markNotificationsRead().catch(() => {});
  }, [hasUnread]);

  return (
    <ul className="flex flex-col divide-y-2 divide-dashed divide-ink">
      {notifications.map((n) => {
        const link = href(n);
        const body = (
          <>
            <Avatar author={n.actor} size="sm" />
            <p className="min-w-0 flex-1 text-sm">
              <span className="font-bold">{n.actor.name}</span> {text[n.type] ?? "did something"}
            </p>
            <TimeAgo iso={n.created_at} short className="shrink-0 text-xs text-muted" />
            {!n.read_at && <span className="size-2.5 shrink-0 rounded-full bg-ink" aria-label="unread" />}
          </>
        );
        const row = `flex items-center gap-3 py-3 ${n.read_at ? "" : "font-medium"}`;
        return (
          <li key={n.id}>
            {link ? (
              <Link href={link} className={`${row} hover:bg-grey-50`}>
                {body}
              </Link>
            ) : (
              <div className={row}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
