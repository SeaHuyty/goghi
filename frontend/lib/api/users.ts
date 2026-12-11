import "server-only";
import type { Author, User } from "../types";
import { ApiError, USER_SERVICE, request } from "./http";

type RawUser = Omit<User, "bio" | "image_url"> & { bio: string; image_url: string };
const toUser = (u: RawUser): User => ({ ...u, bio: u.bio || null, image_url: u.image_url || null });

export async function getUser(id: string): Promise<User | null> {
  try {
    return toUser(await request<RawUser>(USER_SERVICE, `/users/${id}`));
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) return null;
    throw e;
  }
}

/** Users whose name contains the text, best match first (at most 20). */
export async function searchUsers(query: string): Promise<Author[]> {
  const res = await request<{ results: { id: string; name: string; image_url: string }[] | null }>(
    USER_SERVICE,
    `/users/search?q=${encodeURIComponent(query)}`,
  );
  return (res.results ?? []).map((u) => ({ ...u, image_url: u.image_url || null }));
}

export const toAuthor = (u: Pick<User, "id" | "name" | "image_url">): Author => ({
  id: u.id,
  name: u.name,
  image_url: u.image_url,
});

/**
 * user-service replaces every field on PUT, so callers pass the whole current user with the changes applied.
 * An empty image_url clears the photo (the avatar falls back to the illustration).
 */
export async function updateUser(
  id: string,
  input: { name: string; bio: string; image_url: string; email: string },
): Promise<User> {
  return toUser(await request<RawUser>(USER_SERVICE, `/users/${id}`, { method: "PUT", body: input }));
}
