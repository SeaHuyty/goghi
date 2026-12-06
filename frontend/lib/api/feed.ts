import "server-only";
import type { Author, Comment, CommentWithAuthor, FeedPost, Post, Profile } from "../types";
import { listFollowers, listFollowing, followerAsAuthor } from "./follows";
import { getPost, listLikes, listPosts, listPostsByUser, listComments, listReplies } from "./posts";
import { getCurrentUserId } from "./session";
import { getUser, toAuthor } from "./users";

const UNKNOWN: Omit<Author, "id"> = { name: "Unknown user", image_url: null };

/** post-service returns this many posts per page. */
export const FEED_PAGE_SIZE = 30;

export async function getFeed(page = 0): Promise<FeedPost[]> {
  const [me, posts] = await Promise.all([getCurrentUserId(), listPosts(page)]);
  return withAuthorsAndLikes(posts, me);
}

/** One post with its author and whether the current user liked it; null if it doesn't exist. */
export async function getPostDetail(postId: string): Promise<FeedPost | null> {
  const [me, post] = await Promise.all([getCurrentUserId(), getPost(postId)]);
  if (!post) return null;
  return (await withAuthorsAndLikes([post], me))[0];
}

async function withAuthorsAndLikes(posts: Post[], me: string): Promise<FeedPost[]> {

  const authorIds = [...new Set(posts.map((p) => p.user_id))];
  const authors = new Map<string, Author>(
    await Promise.all(
      authorIds.map(async (id) => {
        const user = await getUser(id).catch(() => null);
        return [id, user ? toAuthor(user) : { id, ...UNKNOWN }] as const;
      }),
    ),
  );

  const liked = await Promise.all(
    posts.map((p) =>
      listLikes(p.id)
        .then((likes) => likes.some((l) => l.user_id === me))
        .catch(() => false),
    ),
  );

  return posts.map((p, i) => ({ ...p, author: authors.get(p.user_id)!, liked_by_me: liked[i] }));
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const user = await getUser(userId);
  if (!user) return null;

  const [posts, followers, following] = await Promise.all([
    listPostsByUser(userId),
    listFollowers(userId),
    listFollowing(userId),
  ]);
  return { user, posts, follower_count: followers.length, following_count: following.length };
}

export async function getSuggestions(): Promise<Author[]> {
  const me = await getCurrentUserId();
  const [followers, following] = await Promise.all([listFollowers(me), listFollowing(me)]);
  const followed = new Set(following.map((f) => f.user_id));
  return followers.filter((f) => !followed.has(f.follower_id)).map(followerAsAuthor).slice(0, 5);
}

export async function getComments(postId: string, page = 0): Promise<CommentWithAuthor[]> {
  return withAuthors(await listComments(postId, page));
}

export async function getReplies(commentId: string, page = 0): Promise<CommentWithAuthor[]> {
  return withAuthors(await listReplies(commentId, page));
}

async function withAuthors(comments: Comment[]): Promise<CommentWithAuthor[]> {
  const authorIds = [...new Set(comments.map((c) => c.user_id))];
  const authors = new Map<string, Author>(
    await Promise.all(
      authorIds.map(async (id) => {
        const user = await getUser(id).catch(() => null);
        return [id, user ? toAuthor(user) : { id, ...UNKNOWN }] as const;
      }),
    ),
  );

  return comments.map((c) => ({ ...c, author: authors.get(c.user_id)! }));
}