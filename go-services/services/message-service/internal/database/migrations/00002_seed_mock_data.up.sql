-- Mock data for local development. Runs once on a fresh volume
-- (docker-entrypoint-initdb.d). User ids match user-service's seed data.
-- Dara    8d41b6f0-2c97-4a3e-b5d8-0e6f93a1c702 (CURRENT_USER_ID in the frontend)
-- Sokha   3f2a9c1e-7b64-4d8a-9e21-5c0a1b7d4e01
-- Lina    c7e05a92-91d3-4f6b-8a14-3b2d7c5e9f03

INSERT INTO conversations (id, user_a, user_b, created_at, last_message_at) VALUES
  ('d0c00000-0000-4000-8000-000000000001',
   LEAST('8d41b6f0-2c97-4a3e-b5d8-0e6f93a1c702'::uuid, '3f2a9c1e-7b64-4d8a-9e21-5c0a1b7d4e01'::uuid),
   GREATEST('8d41b6f0-2c97-4a3e-b5d8-0e6f93a1c702'::uuid, '3f2a9c1e-7b64-4d8a-9e21-5c0a1b7d4e01'::uuid),
   now() - interval '2 days', now() - interval '12 minutes'),
  ('d0c00000-0000-4000-8000-000000000002',
   LEAST('8d41b6f0-2c97-4a3e-b5d8-0e6f93a1c702'::uuid, 'c7e05a92-91d3-4f6b-8a14-3b2d7c5e9f03'::uuid),
   GREATEST('8d41b6f0-2c97-4a3e-b5d8-0e6f93a1c702'::uuid, 'c7e05a92-91d3-4f6b-8a14-3b2d7c5e9f03'::uuid),
   now() - interval '5 days', now() - interval '1 day')
ON CONFLICT DO NOTHING;

INSERT INTO messages (conversation_id, sender_id, content, created_at, read_at) VALUES
  ('d0c00000-0000-4000-8000-000000000001', '3f2a9c1e-7b64-4d8a-9e21-5c0a1b7d4e01', 'Hey Dara! Loved the Angkor shot you liked 😄',          now() - interval '2 days',    now() - interval '2 days'),
  ('d0c00000-0000-4000-8000-000000000001', '8d41b6f0-2c97-4a3e-b5d8-0e6f93a1c702', 'Haha thanks! What time did you get there?',          now() - interval '47 hours',  now() - interval '47 hours'),
  ('d0c00000-0000-4000-8000-000000000001', '3f2a9c1e-7b64-4d8a-9e21-5c0a1b7d4e01', 'Around 4:30. Worth it, go before the crowds.',         now() - interval '46 hours',  now() - interval '46 hours'),
  ('d0c00000-0000-4000-8000-000000000001', '3f2a9c1e-7b64-4d8a-9e21-5c0a1b7d4e01', 'Are you coming to the photo walk this weekend?',       now() - interval '12 minutes', NULL),
  ('d0c00000-0000-4000-8000-000000000002', 'c7e05a92-91d3-4f6b-8a14-3b2d7c5e9f03', 'Any book recommendations?',                            now() - interval '5 days',    now() - interval '5 days'),
  ('d0c00000-0000-4000-8000-000000000002', '8d41b6f0-2c97-4a3e-b5d8-0e6f93a1c702', 'The Go Programming Language, if you want a nerdy one.', now() - interval '1 day',     now() - interval '1 day');
