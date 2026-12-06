"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { CommentWithAuthor, FeedPost, Message } from "../types";
import { getFeed, getReplies } from "./feed";
import { follow, listFollowing, unfollow } from "./follows";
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

/**
 * Follow (true) or unfollow (false) someone; resolves to the new state. Repeating the current state is
 * fine: following twice makes user-service fail, so that case checks whether the follow already exists,
 * and unfollowing someone you don't follow (404) counts as done.
 */
export async function setFollowing(userId: string, follow_: boolean): Promise<boolean> {
  const me = await getCurrentUserId();
  if (userId === me) throw new Error("You can't follow yourself.");
  if (follow_) {
    try {
      await follow(userId, me);
    } catch (e) {
      const following = await listFollowing(me);
      if (!following.some((f) => f.user_id === userId)) throw e;
    }
  } else {
    try {
      await unfollow(userId, me);
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 404)) throw e;
    }
  }
  revalidatePath("/feed");
  revalidatePath("/messages");
  revalidatePath("/profile");
  revalidatePath(`/profile/${userId}`);
  return follow_;
}

export async function unfollowUser(userId: string) {
  await setFollowing(userId, false);
}

/** "Message" on a profile: open (or reuse) the conversation with this user and go to it. */
export async function messageUser(userId: string) {
  const id = await startConversation(userId);
  redirect(`/messages/${id}`);
}
