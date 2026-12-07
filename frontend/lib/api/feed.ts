import "server-only";
import type { Author, Comment, CommentWithAuthor, FeedPost, FeedPostBase, MusicMeta, Post, Profile } from "../types";
import { listFollowers, listFollowing, followerAsAuthor } from "./follows";
import { getMusicMeta } from "./music-meta";
import { getPost, listPosts, listPostsByUser, listComments, listReplies } from "./posts";
import { getCurrentUserId } from "./session";
import { getUser, toAuthor } from "./users";

const UNKNOWN: Omit<Author, "id"> = { name: "Unknown user", image_url: null };

export const FEED_PAGE_SIZE = 30;

export async function getFeed(page = 0): Promise<FeedPost[]> {
  return withAuthors(await listPosts(page));
}

/** One post with its author and the viewer's flags; null if it doesn't exist. */
export async function getPostDetail(postId: string): Promise<FeedPost | null> {
  const post = await getPost(postId);
  if (!post) return null;
  return (await withAuthors([post]))[0];
}

/** A post just created by the viewer, shaped like a feed entry so it can be shown without reloading. */
export async function toFeedPost(post: Post): Promise<FeedPost> {
  return (await withAuthors([post]))[0];
}

/** Looks up each author once (posts and the posts they repost) and resolves music titles. */
async function withAuthors(posts: Post[]): Promise<FeedPost[]> {
  const all = posts.flatMap((p) => (p.original ? [p, p.original] : [p]));

  const authorIds = [...new Set(all.map((p) => p.user_id))];
  const musicUrls = [...new Set(all.flatMap((p) => (p.music_url ? [p.music_url] : [])))];
  const [authors, music] = await Promise.all([
    authorMap(authorIds),
    Promise.all(musicUrls.map(async (url) => [url, await getMusicMeta(url)] as const)).then(
      (entries) => new Map<string, MusicMeta | null>(entries),
    ),
  ]);

  const base = (post: Post): FeedPostBase => {
    const { original, ...p } = post;
    void original; // shown as its own entry, not nested
    return {
    ...p,
    author: authors.get(p.user_id)!,
    liked_by_me: p.liked_by_me ?? false,
    reposted_by_me: p.reposted_by_me ?? false,
    music: p.music_url ? (music.get(p.music_url) ?? null) : null,
    };
  };

  return posts.map((p) => ({ ...base(p), original: p.original ? base(p.original) : null }));
}

async function authorMap(ids: string[]): Promise<Map<string, Author>> {
  return new Map<string, Author>(
    await Promise.all(
      ids.map(async (id) => {
        const user = await getUser(id).catch(() => null);
        return [id, user ? toAuthor(user) : { id, ...UNKNOWN }] as const;
      }),
    ),
  );
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const user = await getUser(userId);
  if (!user) return null;

  const [posts, followers, following] = await Promise.all([
    listPostsByUser(userId).then(withAuthors),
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
  return withCommentAuthors(await listComments(postId, page));
}

export async function getReplies(commentId: string, page = 0): Promise<CommentWithAuthor[]> {
  return withCommentAuthors(await listReplies(commentId, page));
}

async function withCommentAuthors(comments: Comment[]): Promise<CommentWithAuthor[]> {
  const authors = await authorMap([...new Set(comments.map((c) => c.user_id))]);
  return comments.map((c) => ({ ...c, author: authors.get(c.user_id)! }));
}