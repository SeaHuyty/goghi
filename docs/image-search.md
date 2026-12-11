# Image Search Service

## Goal

A user types a text query in any supported language and sees the posts whose images best match it. A new Python FastAPI `search-service` embeds images with a multilingual CLIP model and ranks them by cosine similarity. Scope is text-to-image only; there is no search by uploaded image.

## Data model

Every image belongs to one post, and every post belongs to one user. Posts already have a `caption` column, so captions need no schema change. Caption can be empty (plain reposts, music-only posts); seed posts always set one. Plain reposts have no images of their own, so they are never indexed.

| Entity | Owner service / DB | Key fields |
| --- | --- | --- |
| User | user-service (also holds the password; auth-service stores only refresh tokens) | `id`, name, email |
| Post | post-service | `id`, `user_id`, `caption` |
| Image | post-service (`post_images`) | `id`, `post_id`, `image_url` |
| Image embedding | search-service (new DB) | `image_id` PK, `post_id`, `embedding vector(512)` |

The search DB stores only IDs and vectors. Post content, captions and user data stay in their owning services.

## Seeding (about 1,000 images, under 30 MB)

### Seed images

`search-service/seed/convert_images.py` converted the original JPGs (since deleted; the WebP files are the source of truth) and downloaded the old pinimg seed images, then wrote WebP files (max side 1080, quality 80) to `post-service/internal/seed-images/`. Each file is named `base32(sha256)[:26].webp`, which matches post-service's upload filename rule, and exact duplicates collapse to one file. Result: 805 files, 20 MB. The list is in `search-service/seed/seed-images.json`.

post-service bakes this folder into its Docker image (`SEED_UPLOAD_DIR`). `GET /uploads/{file}` serves from the uploads volume first, then from the seed folder, so seed `image_url`s look like `http://localhost:8081/uploads/<file>.webp`. Embeddings are computed from these WebP files.

### Seed script

`search-service/seed/generate.py` regenerates all seed data as SQL migrations, which each service's Postgres loads from `/docker-entrypoint-initdb.d`. It embeds every WebP file with clip-ViT-B-32 (`embed_images.py`, about 1.5 minutes on CPU, cached in `seed/.cache/`; `--reembed` skips the cache), then runs `build_seed.py` and `export_embeddings.py`. The output is the same on every run.

1. The 13 old pinimg images stay in their existing posts. The script rewrites their URLs in post-service `00002` to the WebP files.
2. It creates 200 new users (mostly Khmer names, some with bios, most posters use one of their own images as avatar), plus a follow graph. Output: user-service `00003_seed_bulk_users.up.sql`. auth-service needs no seed rows.
3. It groups the other 792 images into posts of 1–4 visually similar images (cosine ≥ 0.72) and assigns them to users with a skewed distribution: some users post a lot, about 20% never post. Captions come from a zero-shot CLIP theme of the first image (forest, city, food, …), in English and Khmer.
4. It adds likes and comments. Output: post-service `00005_seed_bulk_posts.up.sql`.
5. It writes `seed/seed-posts.json` (post_id, image_id, file for all 805 images), which the embeddings export uses.

Result: 205 users, about 2,750 follows, 490 posts (477 new), 805 images, about 4,200 likes and 530 comments. All IDs are uuid5 values and the random seed is fixed, so the output is the same on every run. Every insert uses `ON CONFLICT DO NOTHING`.

### Committed embeddings

The embedding runs once, on one machine. Its output is committed so teammates never re-embed.

```
one person:  generate.py → embed 805 images → user/post seed SQL + embeddings SQL → commit
everyone:    docker compose up → postgres-search-service runs embeddings.sql → ready
```

- The embeddings live in `search-service/migrations/00002_seed_embeddings.up.sql` (after `00001_init_schema.up.sql`). That folder is mounted to `/docker-entrypoint-initdb.d`, like the other services' seed data. Postgres loads it when the volume is first created.
- Every service with seed data (user, post, message, search) reloads it from its migrations folder after `docker compose down -v`. auth-service and notification-service start empty by design. Seed images are baked into the post-service Docker image, so the uploads volume can be deleted too.
- Users, posts and images use fixed UUIDs in their seed SQL, so `image_id` and `post_id` in `embeddings.sql` match on every machine.
- Size: 4 MB as SQL text, so it can be committed without Git LFS.
- Regenerate and re-commit it only when the seed image set or the CLIP model changes.
- Init scripts run only on an empty volume. After `embeddings.sql` or the user/post seed changes, teammates reset the DB volumes (`docker compose down -v`).

## Search flow

Search is brute force: compare the query vector with all 805 image vectors and keep the 20 best. At this size an exact scan takes about a millisecond, so there is no vector index.

1. The frontend calls `GET /search?q=<text>` (optional `limit`, 1–20, default 20).
2. search-service embeds `q` with the multilingual CLIP text encoder and L2-normalises it.
3. It runs one exact cosine query (below) and returns `{"results": [{post_id, image_id, score}]}`, best first. `score` is the cosine similarity.
4. The frontend fetches those posts from post-service to get the image URLs, then shows the matching images as a grid in score order. Each tile links to its post, so two tiles can open the same post.

```sql
SELECT image_id, post_id, score FROM (
    SELECT image_id, post_id, score, score - avg(score) OVER () AS margin
    FROM (
        SELECT image_id, post_id, 1 - (embedding <=> $1) AS score
        FROM image_embeddings
    ) s
) m
WHERE margin >= $2   -- MIN_MARGIN, default 0.045
ORDER BY score DESC
LIMIT $3;
```

CLIP scores sit in a narrow band, so a fixed minimum score does not work: nonsense queries reach 0.24–0.26, while the 20th result of a real query is often 0.23–0.27. Instead a result must beat the query's mean score over all images by `MIN_MARGIN`. Tested on the seed data, 0.045 returns nothing for all seven nonsense queries tried ("asdfgh qwerty", "lorem ipsum dolor", "tax return form", "the", …) and 3–20 results for all 19 real ones in English, French, German and Chinese. A Khmer query also returns nothing, since Khmer is unsupported. Narrow queries such as "dog" or "people smiling" return only a few results. The cutoff is an environment variable, so it can be changed without a rebuild.

Errors use the same shape as the Go services: `{"error": "..."}`. A missing or too long `q` (over 200 characters) or a bad `limit` returns 400. A bad or expired token returns 401.

## Service and stack

```mermaid
flowchart LR
    seed[Seed script<br/>Python, runs once]
    ua[user + auth<br/>Go, own Postgres]
    post[post-service<br/>Go, posts + images]
    db[(search DB<br/>Postgres + pgvector)]
    search[search-service<br/>FastAPI, CLIP text encoder]
    fe[Frontend<br/>Next.js]

    seed -- create users --> ua
    seed -- posts + images --> post
    seed -- embeddings.sql --> db
    fe -- "GET /search?q=" --> search
    search -- top 20 cosine --> db
    fe -- fetch posts by ID --> post
```

The seed script runs once and writes to all three stores. At query time the frontend gets ranked IDs from search-service, then loads the posts from post-service.

| Part | Choice |
| --- | --- |
| Runtime | Python 3.12, FastAPI, uvicorn with 1 worker; model loaded once at startup, encoding run in a threadpool |
| Image encoder | sentence-transformers `clip-ViT-B-32` (512-dim) |
| Text encoder | `clip-ViT-B-32-multilingual-v1`, which maps 50+ languages into the same 512-dim space. Khmer is not supported (its tokenizer maps Khmer to `[UNK]`); accepted limit |
| Vector store | Postgres with pgvector (`pgvector/pgvector:pg16` image), no index |
| Auth | Same rule as post-service (`auth.ReadsArePublic`): `GET /search` is public. If a token is sent, verify it with PyJWT: HS256, shared `JWT_SECRET`, `iss` = `goghi-auth` |
| Ops | Port 8086 (8081–8085 taken), `/health`, JSON request logs with `X-Request-ID`, Compose services `search-service` and `postgres-search-service`. Prometheus `/metrics` and the CI job come later |

Both encoders are baked into the Docker image. The text encoder loads at startup; the image encoder loads when the first new image arrives.

## Indexing new images

1. post-service saves a post's images and publishes one `events.image.added` event (post ID, image IDs and URLs) on the `GOGHI_EVENTS` stream.
2. search-service reads it with the durable consumer `search-service`, downloads each image, embeds it and inserts the row. Failures are retried up to 10 times.
3. It downloads only `<R2_PUBLIC_URL>/uploads/…`, because image URLs come from users. Without `NATS_URL` and `R2_PUBLIC_URL`, search works but indexing is off.

To index anything that was missed, run `python -m app.backfill --env ../go-services/.env` in `search-service/` (`--dry-run` only counts).

## Changes to existing services

- [x] post-service: `GET /posts?ids=a,b,c` fetches up to 50 posts at once, in the order given. Duplicate IDs collapse to one, and IDs that no longer exist are skipped. A missing or invalid UUID returns 400. It is public like other reads. With a token, `liked_by_me` and `reposted_by_me` are filled in.
- [x] Frontend: an Explore link in the nav (desktop links and the phone tab bar) opens `/explore`. It has a search box on top. Without a query it shows a grid of 30 random photos and a Shuffle button. With a query (`/explore?q=…`) it calls search-service, loads the posts with `GET /posts?ids=` to get the image URLs, and shows the matching photos in score order. Every tile links to its post. Compose passes `SEARCH_SERVICE_URL` to the frontend.
- [x] post-service: `GET /images/random?limit=n` returns up to n images (default 30, at most 60) in random order for the Explore grid. It is public.
- [x] Compose: `search-service` and `postgres-search-service` (pgvector), with `SEARCH_DB_PASSWORD` in `.env`.
- [ ] Ops and CI: `/metrics`, a Prometheus scrape target, and a Python lint/test/build job.

## Open questions

- Deleting a post or image leaves its embedding behind. The frontend drops such results, but they still use up result slots.
