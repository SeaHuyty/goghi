"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { CommentWithAuthor, FeedPost, Message } from "../types";
import { getFeed, getReplies, toFeedPost } from "./feed";
import { follow, listFollowing, unfollow } from "./follows";
import { openConversation, postMessage } from "./messages";
import { parseMusicUrl } from "../music";
import { createComment, createPost, deletePost, deleteRepost, getPost, likePost, unlikePost, uploadFile } from "./posts";
import { getCurrentUser, getCurrentUserId } from "./session";
import { getUser, toAuthor, updateUser } from "./users";
import { ApiError } from "./http";
import { markAllNotificationsRead } from "./notifications";

export async function setLiked(postId: string, liked: boolean) {
  try {
    await (liked ? likePost(postId) : unlikePost(postId));
  } catch (e) {
    if (!(e instanceof ApiError && (e.status === 409 || e.status === 404))) throw e;
  }
}

export async function followUser(userId: string) {
  await follow(userId);
  revalidatePath("/");
}

export async function uploadImage(formData: FormData): Promise<string> {
  const file = formData.get("file");
  if (!(file instanceof File)) throw new Error("No file to upload.");
  return uploadFile(file);
}

export type ProfileState = { error?: string; saved?: boolean } | null;

const MAX_PHOTO = 5 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

/** Saves name, bio and photo for the logged-in user. `remove_photo=1` goes back to the illustrated avatar. */
export async function updateProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const name = String(formData.get("name") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  if (name.length < 2 || name.length > 60) return { error: "Name must be 2 to 60 characters." };
  if (bio.length > 300) return { error: "Bio can be up to 300 characters." };

  const photo = formData.get("photo");
  const hasPhoto = photo instanceof File && photo.size > 0;
  if (hasPhoto && (!PHOTO_TYPES.includes(photo.type) || photo.size > MAX_PHOTO)) {
    return { error: "Use a JPEG, PNG, GIF or WebP photo up to 5 MB." };
  }

  try {
    const me = await getCurrentUser();
    let imageUrl = me.image_url ?? "";
    if (formData.get("remove_photo") === "1") imageUrl = "";
    if (hasPhoto) imageUrl = await uploadFile(photo);
    await updateUser(me.id, { name, bio, image_url: imageUrl, email: me.email });
  } catch (e) {
    if (e instanceof ApiError && e.status < 500) return { error: e.message };
    return { error: "Could not save your profile. Try again." };
  }
  revalidatePath("/", "layout");
  return { saved: true };
}

function revalidatePosts() {
  revalidatePath("/feed");
  revalidatePath("/profile");
}

/** Creates a post and returns it as a feed entry, so the feed can show it straight away. */
export async function addPost(caption: string, image_urls: string[], musicUrl?: string): Promise<FeedPost> {
  const music = musicUrl?.trim() || undefined;
  if (music && !parseMusicUrl(music)) throw new Error("Unsupported music link.");
  const post = await createPost({ caption: caption.trim(), imageUrls: image_urls, musicUrl: music });
  revalidatePosts();
  return toFeedPost(post);
}

/**
 * Plain repost. Resolves to true when the post is now reposted by the user
 * (also when it already was: post-service answers 409).
 */
export async function repost(postId: string): Promise<true> {
  try {
    await createPost({ repostOf: postId });
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 409)) throw e;
  }
  revalidatePosts();
  return true;
}

/** Undo the user's plain repost; a repost that is already gone counts as undone. */
export async function undoRepost(postId: string) {
  try {
    await deleteRepost(postId);
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 404)) throw e;
  }
  revalidatePosts();
}

/** Quote repost: the user's own words above the shared post. Returns the new post's id. */
export async function quotePost(postId: string, caption: string): Promise<string> {
  const text = caption.trim();
  if (!text) throw new Error("Write something to quote this post.");
  const post = await createPost({ caption: text, repostOf: postId });
  revalidatePosts();
  return post.id;
}

/** Deletes one of the user's own posts (post-service checks ownership too; this gives a clear message). */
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
  return (await openConversation(otherUserId)).id;
}

export async function sendMessage(conversationId: string, content: string): Promise<Message> {
  const sent = await postMessage(conversationId, content.trim());
  // the conversation list (last message, order) lives in the messages layout beside the open chat
  revalidatePath("/messages", "layout");
  return sent;
}

export async function addComment(
  postId: string,
  content: string,
  parentId?: string,
  imageUrl?: string,
): Promise<CommentWithAuthor> {
  const me = await getCurrentUser();
  const comment = await createComment(postId, content.trim(), parentId, imageUrl || undefined);
  revalidatePath("/feed");
  revalidatePath(`/post/${postId}`);
  return { ...comment, author: toAuthor(me) };
}

export async function loadReplies(commentId: string): Promise<CommentWithAuthor[]> {
  return getReplies(commentId);
}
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
      await follow(userId);
    } catch (e) {
      const following = await listFollowing(me);
      if (!following.some((f) => f.user_id === userId)) throw e;
    }
  } else {
    try {
      await unfollow(userId);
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

export async function markNotificationsRead() {
  await markAllNotificationsRead();
}
