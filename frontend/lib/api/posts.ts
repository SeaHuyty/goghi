import "server-only";
import type { Comment, Like, Post, PostImage } from "../types";
import { ApiError, POST_SERVICE, authHeader, onUnauthorized, request } from "./http";

const orEmpty = <T>(v: T[] | null): T[] => v ?? [];
const withImages = (p: Post): Post => ({
  ...p,
  images: p.images ?? [],
  repost_count: p.repost_count ?? 0,
  repost_of: p.repost_of ?? null,
  music_url: p.music_url || null,
  original: p.original ? withImages(p.original) : undefined,
});

// The access token sent with every request tells post-service who is looking, so it adds
// liked_by_me and reposted_by_me to each post.
export async function listPosts(page = 0): Promise<Post[]> {
  const posts = orEmpty(await request<Post[] | null>(POST_SERVICE, `/posts?page=${page}`));
  return posts.map(withImages);
}

/** Posts in the order of `ids` (at most 50); ids of deleted posts are left out. */
export async function listPostsByIds(ids: string[]): Promise<Post[]> {
  if (ids.length === 0) return [];
  const query = ids.map(encodeURIComponent).join(",");
  return orEmpty(await request<Post[] | null>(POST_SERVICE, `/posts?ids=${query}`)).map(withImages);
}

/** Up to `limit` images from any post, in random order. */
export async function randomImages(limit = 30): Promise<PostImage[]> {
  return orEmpty(await request<PostImage[] | null>(POST_SERVICE, `/images/random?limit=${limit}`));
}

/** Resolves to null when the post doesn't exist. */
export async function getPost(postId: string): Promise<Post | null> {
  try {
    return withImages(await request<Post>(POST_SERVICE, `/post/${encodeURIComponent(postId)}`));
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400 || e.status === 500)) return null;
    throw e;
  }
}

export async function listPostsByUser(userId: string, page = 0): Promise<Post[]> {
  const posts = orEmpty(await request<Post[] | null>(POST_SERVICE, `/posts/${encodeURIComponent(userId)}?page=${page}`));
  return posts.map(withImages);
}

export async function listLikes(postId: string): Promise<Like[]> {
  return orEmpty(await request<Like[] | null>(POST_SERVICE, `/post/${postId}/likes`));
}

export function likePost(postId: string) {
  return request<Like>(POST_SERVICE, `/post/${postId}/likes`, { method: "POST" });
}

export function unlikePost(postId: string) {
  return request<void>(POST_SERVICE, `/post/${postId}/likes`, { method: "DELETE" });
}

const withImageUrl = (c: Comment): Comment => ({ ...c, image_url: c.image_url || null });

export async function listComments(postId: string, page = 0): Promise<Comment[]> {
  return orEmpty(await request<Comment[] | null>(POST_SERVICE, `/post/${postId}/comments?page=${page}`)).map(withImageUrl);
}

export async function createComment(postId: string, content: string, parentId?: string, imageUrl?: string) {
  const comment = await request<Comment>(POST_SERVICE, `/post/${postId}/comments`, {
    method: "POST",
    body: {
      content,
      ...(parentId ? { parent_id: parentId } : {}),
      ...(imageUrl ? { image_url: imageUrl } : {}),
    },
  });
  return withImageUrl(comment);
}

export async function listReplies(commentId: string, page = 0): Promise<Comment[]> {
  return orEmpty(
    await request<Comment[] | null>(POST_SERVICE, `/comments/${encodeURIComponent(commentId)}/replies?page=${page}`),
  ).map(withImageUrl);
}

export async function uploadFile(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch(`${POST_SERVICE}/uploads`, { method: "POST", body, cache: "no-store", headers: await authHeader() });
  if (!res.ok) {
    onUnauthorized(res.status);
    throw new ApiError(res.status, res.statusText);
  }
  return ((await res.json()) as { url: string }).url;
}

export type NewPost = {
  caption?: string;
  imageUrls?: string[];
  musicUrl?: string;
  /** With no caption this is a plain repost (409 when already reposted); with a caption, a quote. */
  repostOf?: string;
};

export function createPost({ caption = "", imageUrls = [], musicUrl, repostOf }: NewPost) {
  return request<Post>(POST_SERVICE, `/post`, {
    method: "POST",
    body: {
      caption,
      images: imageUrls.map((url) => ({ url })),
      ...(musicUrl ? { music_url: musicUrl } : {}),
      ...(repostOf ? { repost_of: repostOf } : {}),
    },
  });
}

/** Undo the user's plain repost of a post (404 when there is none). */
export function deleteRepost(postId: string) {
  return request<void>(POST_SERVICE, `/post/${encodeURIComponent(postId)}/repost`, { method: "DELETE" });
}

/** post-service only deletes the logged-in user's own post (403 otherwise). */
export function deletePost(postId: string) {
  return request<void>(POST_SERVICE, `/post/${encodeURIComponent(postId)}`, { method: "DELETE" });
}
