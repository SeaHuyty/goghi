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
  created_at: string;
  updated_at: string;
};

export type Comment = {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  parent_id: string | null;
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

export type FeedPost = Post & {
  author: Author;
  liked_by_me: boolean;
};

export type Profile = {
  user: User;
  posts: Post[];
  follower_count: number;
  following_count: number;
};

export type CommentWithAuthor = Comment & { author: Author };

export type ConversationWithUser = Conversation & { other: Author };
export type NotificationType = "post.liked" | "post.commented" | "comment.replied" | "user.followed";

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
