"use server";

import { revalidatePath } from "next/cache";
import type { CommentWithAuthor, FeedPost, Message } from "../types";
import { getFeed, getReplies } from "./feed";
import { follow } from "./follows";
import { openConversation, postMessage } from "./messages";
import { createComment, likePost, unlikePost, createPost, uploadFile } from "./posts";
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

export async function addPost(caption: string, image_urls: string[]) {
  await createPost(await getCurrentUserId(), caption.trim(), image_urls);
  revalidatePath("/")
  revalidatePath("/profile");
}

export async function startConversation(otherUserId: string): Promise<string> {
  const me = await getCurrentUserId();
  if (otherUserId === me || !(await getUser(otherUserId))) throw new Error("Can't message this user.");
  return (await openConversation(me, otherUserId)).id;
}

export async function sendMessage(conversationId: string, content: string): Promise<Message> {
  return postMessage(conversationId, await getCurrentUserId(), content.trim());
}

export async function addComment(postId: string, content: string, parentId?: string): Promise<CommentWithAuthor> {
  const me = await getCurrentUser();
  const comment = await createComment(postId, me.id, content.trim(), parentId);
  revalidatePath("/");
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
