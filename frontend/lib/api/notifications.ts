import "server-only";
import type { Author, Notification, NotificationWithActor } from "../types";
import { NOTIFICATION_SERVICE, request } from "./http";
import { getUser, toAuthor } from "./users";

const UNKNOWN = { name: "Unknown user", image_url: null };

export async function getNotifications(page = 0): Promise<NotificationWithActor[]> {
  const list = (await request<Notification[] | null>(NOTIFICATION_SERVICE, `/notifications?page=${page}`)) ?? [];
  const ids = [...new Set(list.map((n) => n.actor_id))];
  const actors = new Map<string, Author>(
    await Promise.all(
      ids.map(async (id) => {
        const user = await getUser(id).catch(() => null);
        return [id, user ? toAuthor(user) : { id, ...UNKNOWN }] as const;
      }),
    ),
  );
  return list.map((n) => ({ ...n, actor: actors.get(n.actor_id)! }));
}

export async function getUnreadCount(): Promise<number> {
  try {
    return (await request<{ count: number }>(NOTIFICATION_SERVICE, `/notifications/unread-count`)).count;
  } catch {
    return 0;
  }
}

export function markAllNotificationsRead() {
  return request<void>(NOTIFICATION_SERVICE, `/notifications/read`, { method: "POST" });
}
