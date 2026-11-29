-- One-level replies: a reply points at a top-level comment (parent_id IS NULL).
-- Replying to a reply is stored under that reply's top-level comment (enforced in the service).
-- Deleting a comment deletes its replies.
ALTER TABLE comments
    ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES comments(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON comments(parent_id, created_at);

-- Mock replies (ids match 00002_seed_mock_data).
INSERT INTO comments (id, post_id, user_id, content, parent_id, created_at) VALUES
  ('d1000000-0000-4000-8000-000000000101', 'a1f0c3d2-6e5b-4a79-8c10-7d2e9b4f5a11', '3f2a9c1e-7b64-4d8a-9e21-5c0a1b7d4e01', '@Dara Thanks! It was a 4am start 😅', 'd1000000-0000-4000-8000-000000000001', now() - interval '13 minutes'),
  ('d1000000-0000-4000-8000-000000000102', 'a1f0c3d2-6e5b-4a79-8c10-7d2e9b4f5a11', 'c7e05a92-91d3-4f6b-8a14-3b2d7c5e9f03', '@Sokha Worth it though',             'd1000000-0000-4000-8000-000000000001', now() - interval '10 minutes'),
  ('d1000000-0000-4000-8000-000000000103', 'a2e1d4c3-7f6c-4b8a-9d21-8e3f0c5a6b22', '8d41b6f0-2c97-4a3e-b5d8-0e6f93a1c702', '@Sokha Ethiopian, light roast.',      'd1000000-0000-4000-8000-000000000004', now() - interval '75 minutes')
ON CONFLICT DO NOTHING;
