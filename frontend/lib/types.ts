export type User = {
  id: string;
  name: string;
  bio: string | null;
  email: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
};

export type PostImage = {
  id: string;
  post_id: string;
  url: string;
  width?: number;
  height?: number;
  created_at: string;
};

export type Post = {
  id: string;
  caption: string;
  user_id: string;
  images: PostImage[];
  like_count: number;
  comment_count: number;
  repost_count: number;
  /** Set on reposts: the id of the shared post. No caption, photos or music = a plain repost. */
  repost_of: string | null;
  music_url: string | null;
  /** The reposted post (one level deep); missing when it was deleted. */
  original?: Post;
  /** Only present when the request passed ?viewer=<userId>. */
  liked_by_me?: boolean;
  reposted_by_me?: boolean;
  created_at: string;
  updated_at: string;
};

export type Comment = {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  parent_id: string | null;
  image_url: string | null;
  reply_count: number;
  created_at: string;
};

export type Like = {
  id: string;
  post_id: string;
  user_id: string;
  created_at: string;
};

export type Follow = {
  id: string;
  user_id: string;
  follower_id: string;
  created_at: string;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  read_at: string | null;
};

export type Conversation = {
  id: string;
  user_ids: [string, string];
  other_user_id: string;
  last_message: Pick<Message, "id" | "sender_id" | "content" | "created_at"> | null;
  unread_count: number;
  created_at: string;
  last_message_at: string;
};

export type Author = Pick<User, "id" | "name" | "image_url">;

/**
 * Title, cover and artist of a music link (provider oEmbed + Apple's iTunes Search API),
 * plus a 30-second preview to play in our own player when iTunes has the song.
 */
export type MusicMeta = {
  title: string;
  /** Best cover we have (iTunes artwork, else the provider's thumbnail). */
  thumbnail_url: string | null;
  author_name: string | null;
  /** Artist name, when known. */
  artist?: string | null;
  /** iTunes album art upscaled to 600×600. */
  artwork_url?: string | null;
  /** 30-second preview (audio-ssl.itunes.apple.com …m4a); null when iTunes doesn't have the song. */
  preview_url?: string | null;
  /** Where the link points (spotify, youtube, …). */
  provider?: "spotify" | "soundcloud" | "youtube" | "apple" | "deezer";
  /** The post's original music link. */
  source_url?: string;
};

/** A post joined with its author (post-service only returns user_id) and the viewer's flags. */
export type FeedPostBase = Omit<Post, "original" | "liked_by_me" | "reposted_by_me"> & {
  author: Author;
  liked_by_me: boolean;
  reposted_by_me: boolean;
  music: MusicMeta | null;
};

export type FeedPost = FeedPostBase & {
  /** The reposted post with its author; null when this isn't a repost or the original was deleted. */
  original: FeedPostBase | null;
};

export type Profile = {
  user: User;
  posts: FeedPost[];
  follower_count: number;
  following_count: number;
};

export type CommentWithAuthor = Comment & { author: Author };

export type ConversationWithUser = Conversation & { other: Author };
export type NotificationType = "post.liked" | "post.commented" | "comment.replied" | "user.followed" | "post.reposted";

export type Notification = {
  id: string;
  type: NotificationType;
  actor_id: string;
  post_id: string | null;
  comment_id: string | null;
  read_at: string | null;
  created_at: string;
};

export type NotificationWithActor = Notification & { actor: Author };

/** A song from the composer's music search. */
export type MusicHit = {
  /** provider + catalogue id */
  key: string;
  title: string;
  artist: string | null;
  artwork: string | null;
  /** 30-second preview to try in the composer; null when the platform has none. */
  preview: string | null;
  /** The link saved on the post (music.apple.com / deezer.com). */
  url: string;
  provider: "apple" | "deezer";
};
