import "server-only";
import type { Author, Conversation, ConversationWithUser, Message } from "../types";
import { ApiError, MESSAGE_SERVICE, request } from "./http";
import { listFollowers, listFollowing } from "./follows";
import { getUser, toAuthor } from "./users";

const enc = encodeURIComponent;

export async function listConversations(userId: string): Promise<Conversation[]> {
  return (await request<Conversation[] | null>(MESSAGE_SERVICE, `/users/${enc(userId)}/conversations`)) ?? [];
}

export async function getConversation(id: string, userId: string): Promise<Conversation | null> {
  try {
    return await request<Conversation>(MESSAGE_SERVICE, `/conversations/${enc(id)}?user_id=${enc(userId)}`);
  } catch (e) {
    if (e instanceof ApiError && [400, 403, 404].includes(e.status)) return null;
    throw e;
  }
}

export function openConversation(userId: string, otherUserId: string) {
  return request<Conversation>(MESSAGE_SERVICE, `/conversations`, {
    method: "POST",
    body: { user_id: userId, other_user_id: otherUserId },
  });
}

export async function listMessages(conversationId: string, userId: string, after?: string): Promise<Message[]> {
  const q = `user_id=${enc(userId)}${after ? `&after=${enc(after)}` : ""}`;
  return (await request<Message[] | null>(MESSAGE_SERVICE, `/conversations/${enc(conversationId)}/messages?${q}`)) ?? [];
}

export function postMessage(conversationId: string, senderId: string, content: string) {
  return request<Message>(MESSAGE_SERVICE, `/conversations/${enc(conversationId)}/messages`, {
    method: "POST",
    body: { sender_id: senderId, content },
  });
}

export function markRead(conversationId: string, userId: string) {
  return request<void>(MESSAGE_SERVICE, `/conversations/${enc(conversationId)}/read`, {
    method: "POST",
    body: { user_id: userId },
  });
}

const UNKNOWN = { name: "Unknown user", image_url: null };

export async function getInbox(userId: string): Promise<ConversationWithUser[]> {
  const conversations = await listConversations(userId);
  const ids = [...new Set(conversations.map((c) => c.other_user_id))];
  const people = new Map<string, Author>(
    await Promise.all(
      ids.map(async (id) => {
        const user = await getUser(id).catch(() => null);
        return [id, user ? toAuthor(user) : { id, ...UNKNOWN }] as const;
      }),
    ),
  );
  return conversations.map((c) => ({ ...c, other: people.get(c.other_user_id)! }));
}

export async function getContacts(userId: string): Promise<Author[]> {
  const [following, followers] = await Promise.all([listFollowing(userId), listFollowers(userId)]);
  const contacts = new Map<string, Author>();
  for (const f of following) contacts.set(f.user_id, { id: f.user_id, name: f.name, image_url: f.image_url || null });
  for (const f of followers) contacts.set(f.follower_id, { id: f.follower_id, name: f.name, image_url: f.image_url || null });
  contacts.delete(userId);
  return [...contacts.values()].sort((a, b) => a.name.localeCompare(b.name));
}
