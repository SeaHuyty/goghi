"use server";

import { revalidatePath } from "next/cache";
import type { CommentWithAuthor, FeedPost, Message } from "../types";
import { getFeed, getReplies } from "./feed";
import { follow } from "./follows";
import { openConversation, postMessage } from "./messages";
import { parseMusicUrl } from "../music";
import { createComment, createPost, deletePost, deleteRepost, getPost, likePost, unlikePost, uploadFile } from "./posts";
import { getCurrentUser, getCurrentUserId } from "./session";
import { getUser, toAuthor } from "./users";
import { ApiError } from "./http";

export async function setLiked(postId: string, liked: boolean) {
  const me = await getCurrentUserId();
  try {
    await (liked ? likePost(postId, me) : unlikePost(postId, me));
  } catch (e) {
    if (!(e instanceof ApiError && (e.status === 409 || e.status === 404))) throw e;
  }
}

export async function followUser(userId: string) {
  await follow(userId, await getCurrentUserId());
  revalidatePath("/");
}

export async function uploadImage(formData: FormData): Promise<string> {
  const file = formData.get("file");
  if (!(file instanceof File)) throw new Error("No file to upload.");
  return uploadFile(file);
}

function revalidatePosts() {
  revalidatePath("/feed");
  revalidatePath("/profile");
}

export async function addPost(caption: string, image_urls: string[], musicUrl?: string) {
  const music = musicUrl?.trim() || undefined;
  if (music && !parseMusicUrl(music)) throw new Error("Unsupported music link.");
  await createPost(await getCurrentUserId(), { caption: caption.trim(), imageUrls: image_urls, musicUrl: music });
  revalidatePosts();
}

/**
 * Plain repost. Resolves to true when the post is now reposted by the user
 * (also when it already was: post-service answers 409).
 */
export async function repost(postId: string): Promise<true> {
  try {
    await createPost(await getCurrentUserId(), { repostOf: postId });
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 409)) throw e;
  }
  revalidatePosts();
  return true;
}

/** Undo the user's plain repost; a repost that is already gone counts as undone. */
export async function undoRepost(postId: string) {
  try {
    await deleteRepost(postId, await getCurrentUserId());
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 404)) throw e;
  }
  revalidatePosts();
}

/** Quote repost: the user's own words above the shared post. Returns the new post's id. */
export async function quotePost(postId: string, caption: string): Promise<string> {
  const text = caption.trim();
  if (!text) throw new Error("Write something to quote this post.");
  const post = await createPost(await getCurrentUserId(), { caption: text, repostOf: postId });
  revalidatePosts();
  return post.id;
}

/** Deletes one of the user's own posts. post-service has no auth, so ownership is checked here. */
export async function removePost(postId: string) {
  const [me, post] = await Promise.all([getCurrentUserId(), getPost(postId)]);
  if (!post) return;
  if (post.user_id !== me) throw new Error("You can only delete your own posts.");
  await deletePost(postId);
  revalidatePosts();
  revalidatePath(`/post/${postId}`);
}

export async function startConversation(otherUserId: string): Promise<string> {
  const me = await getCurrentUserId();
  if (otherUserId === me || !(await getUser(otherUserId))) throw new Error("Can't message this user.");
  return (await openConversation(me, otherUserId)).id;
}

export async function sendMessage(conversationId: string, content: string): Promise<Message> {
  return postMessage(conversationId, await getCurrentUserId(), content.trim());
}

export async function addComment(
  postId: string,
  content: string,
  parentId?: string,
  imageUrl?: string,
): Promise<CommentWithAuthor> {
  const me = await getCurrentUser();
  const comment = await createComment(postId, me.id, content.trim(), parentId, imageUrl || undefined);
  revalidatePath("/feed");
  revalidatePath(`/post/${postId}`);
  return { ...comment, author: toAuthor(me) };
}

export async function loadReplies(commentId: string): Promise<CommentWithAuthor[]> {
  return getReplies(commentId);
}
/** Next page of the feed for "Load more". */
export async function loadMoreFeed(page: number): Promise<FeedPost[]> {
  return getFeed(page);
}
