-- Reposts, music on posts, and photos in comments. Safe to run more than once.

-- A repost points at the post it shares. A plain repost has an empty caption;
-- a quote repost has a caption. Deleting a post deletes its reposts.
ALTER TABLE posts ADD COLUMN IF NOT EXISTS repost_of UUID REFERENCES posts(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_posts_repost_of ON posts(repost_of);
-- One plain repost per user and post (quote reposts may repeat).
CREATE UNIQUE INDEX IF NOT EXISTS uniq_posts_plain_repost ON posts(user_id, repost_of)
    WHERE repost_of IS NOT NULL AND caption = '';

-- A link to a track (Spotify, SoundCloud, YouTube Music, Apple Music); the service checks the host.
ALTER TABLE posts ADD COLUMN IF NOT EXISTS music_url TEXT;

-- One optional photo per comment (an /uploads URL).
ALTER TABLE comments ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Demo content (user ids match the user-service seed, post ids match 00002).
INSERT INTO posts (id, caption, user_id, music_url, repost_of, created_at, updated_at) VALUES
  ('b1000000-0000-4000-8000-000000000001', 'Late night drive soundtrack 🌙', 'c7e05a92-91d3-4f6b-8a14-3b2d7c5e9f03',
   'https://open.spotify.com/track/0VjIjW4GlUZAMYd2vXMi3b', NULL, now() - interval '40 minutes', now() - interval '40 minutes'),
  ('b1000000-0000-4000-8000-000000000002', '', '1b9d3e74-5a08-4c2f-96e7-d4f8a0b6c104',
   'https://open.spotify.com/track/3n3Ppam7vgaVa1iaRUc9Lp', NULL, now() - interval '3 hours', now() - interval '3 hours'),
  ('b1000000-0000-4000-8000-000000000003', '', 'e5a2c80d-34f1-4b79-8d6a-92c7e1f3b505',
   NULL, 'a1f0c3d2-6e5b-4a79-8c10-7d2e9b4f5a11', now() - interval '12 minutes', now() - interval '12 minutes'),
  ('b1000000-0000-4000-8000-000000000004', 'This. Every single time.', '3f2a9c1e-7b64-4d8a-9e21-5c0a1b7d4e01',
   NULL, 'a3d2e5b4-8a7d-4c9b-8e32-9f4a1d6b7c33', now() - interval '2 hours', now() - interval '2 hours')
ON CONFLICT DO NOTHING;
