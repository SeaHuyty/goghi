import "server-only";
import type { Comment, Like, Post } from "../types";
import { ApiError, POST_SERVICE, request } from "./http";

// Go encodes empty slices as `null` in some places; always hand back arrays.
const orEmpty = <T>(v: T[] | null): T[] => v ?? [];
const withImages = (p: Post): Post => ({
  ...p,
  images: p.images ?? [],
  repost_count: p.repost_count ?? 0,
  repost_of: p.repost_of ?? null,
  music_url: p.music_url || null,
  original: p.original ? withImages(p.original) : undefined,
});

/** `viewer` makes post-service add liked_by_me and reposted_by_me to every post. */
const viewerParam = (viewer?: string) => (viewer ? `&viewer=${encodeURIComponent(viewer)}` : "");

export async function listPosts(page = 0, viewer?: string): Promise<Post[]> {
  const posts = orEmpty(await request<Post[] | null>(POST_SERVICE, `/posts?page=${page}${viewerParam(viewer)}`));
  return posts.map(withImages);
}

/** Resolves to null when the post doesn't exist. */
export async function getPost(postId: string, viewer?: string): Promise<Post | null> {
  try {
    const query = viewer ? `?viewer=${encodeURIComponent(viewer)}` : "";
    return withImages(await request<Post>(POST_SERVICE, `/post/${encodeURIComponent(postId)}${query}`));
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400 || e.status === 500)) return null;
    throw e;
  }
}

export async function listPostsByUser(userId: string, page = 0, viewer?: string): Promise<Post[]> {
  const posts = orEmpty(
    await request<Post[] | null>(POST_SERVICE, `/posts/${encodeURIComponent(userId)}?page=${page}${viewerParam(viewer)}`),
  );
  return posts.map(withImages);
}

export async function listLikes(postId: string): Promise<Like[]> {
  return orEmpty(await request<Like[] | null>(POST_SERVICE, `/post/${postId}/likes`));
}

export function likePost(postId: string, userId: string) {
  return request<Like>(POST_SERVICE, `/post/${postId}/likes`, { method: "POST", body: { user_id: userId } });
}

export function unlikePost(postId: string, userId: string) {
  return request<void>(POST_SERVICE, `/post/${postId}/likes`, { method: "DELETE", body: { user_id: userId } });
}

const withImageUrl = (c: Comment): Comment => ({ ...c, image_url: c.image_url || null });

export async function listComments(postId: string, page = 0): Promise<Comment[]> {
  return orEmpty(await request<Comment[] | null>(POST_SERVICE, `/post/${postId}/comments?page=${page}`)).map(withImageUrl);
}

export async function createComment(postId: string, userId: string, content: string, parentId?: string, imageUrl?: string) {
  const comment = await request<Comment>(POST_SERVICE, `/post/${postId}/comments`, {
    method: "POST",
    body: {
      user_id: userId,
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

// Not using request(): it only sends JSON. fetch sets the multipart Content-Type for FormData itself.
export async function uploadFile(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch(`${POST_SERVICE}/uploads`, { method: "POST", body, cache: "no-store" });
  if (!res.ok) throw new ApiError(res.status, res.statusText);
  return ((await res.json()) as { url: string }).url;
}

export type NewPost = {
  caption?: string;
  imageUrls?: string[];
  musicUrl?: string;
  /** With no caption this is a plain repost (409 when already reposted); with a caption, a quote. */
  repostOf?: string;
};

export function createPost(userId: string, { caption = "", imageUrls = [], musicUrl, repostOf }: NewPost) {
  return request<Post>(POST_SERVICE, `/post`, {
    method: "POST",
    body: {
      user_id: userId,
      caption,
      images: imageUrls.map((url) => ({ url })),
      ...(musicUrl ? { music_url: musicUrl } : {}),
      ...(repostOf ? { repost_of: repostOf } : {}),
    },
  });
}

/** Undo the user's plain repost of a post (404 when there is none). */
export function deleteRepost(postId: string, userId: string) {
  return request<void>(POST_SERVICE, `/post/${encodeURIComponent(postId)}/repost`, {
    method: "DELETE",
    body: { user_id: userId },
  });
}

/** post-service has no auth: callers must check that the user owns the post. */
export function deletePost(postId: string) {
  return request<void>(POST_SERVICE, `/post/${encodeURIComponent(postId)}`, { method: "DELETE" });
}
