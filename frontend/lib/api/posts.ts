import "server-only";
import type { Comment, Like, Post } from "../types";
import { ApiError, POST_SERVICE, authHeader, onUnauthorized, request } from "./http";

const orEmpty = <T>(v: T[] | null): T[] => v ?? [];
const withImages = (p: Post): Post => ({ ...p, images: p.images ?? [] });

export async function listPosts(page = 0): Promise<Post[]> {
  const posts = orEmpty(await request<Post[] | null>(POST_SERVICE, `/posts?page=${page}`));
  return posts.map(withImages);
}

export async function getPost(postId: string): Promise<Post | null> {
  try {
    return withImages(await request<Post>(POST_SERVICE, `/post/${encodeURIComponent(postId)}`));
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400 || e.status === 500)) return null;
    throw e;
  }
}

export async function listPostsByUser(userId: string, page = 0): Promise<Post[]> {
  const posts = orEmpty(await request<Post[] | null>(POST_SERVICE, `/posts/${userId}?page=${page}`));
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

export async function listComments(postId: string, page = 0): Promise<Comment[]> {
  return orEmpty(await request<Comment[] | null>(POST_SERVICE, `/post/${postId}/comments?page=${page}`));
}

export function createComment(postId: string, content: string, parentId?: string) {
  return request<Comment>(POST_SERVICE, `/post/${postId}/comments`, {
    method: "POST",
    body: { content, ...(parentId ? { parent_id: parentId } : {}) },
  });
}

export async function listReplies(commentId: string, page = 0): Promise<Comment[]> {
  return orEmpty(
    await request<Comment[] | null>(POST_SERVICE, `/comments/${encodeURIComponent(commentId)}/replies?page=${page}`),
  );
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

export function createPost(caption: string, imageUrls: string[] = []) {
  return request<Post>(POST_SERVICE, `/post`, {
    method: "POST",
    body: { caption, images: imageUrls.map((url) => ({ url })) },
  });
}
