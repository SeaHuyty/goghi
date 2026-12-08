# goghi

A small social app built as microservices: a Next.js frontend and five Go services, each with its own PostgreSQL database, talking over HTTP and NATS JetStream events.

| Service | Port | Database | Owns |
|---|---|---|---|
| frontend (Next.js) | 3000 | – | feed, post, profile and messages pages |
| post-service (Go) | 8081 | `post_service_db` | posts, comments and replies, likes, images |
| user-service (Go) | 8082 | `user_service_db` | users, follows |
| message-service (Go) | 8083 | `message_service_db` | conversations, messages |
| auth-service (Go) | 8084 | `auth_service_db` | login, sign-up, access and refresh tokens |
| notification-service (Go) | 8085 | `notification_service_db` | notifications (likes, comments, replies, follows) |
| NATS JetStream | 4222 (internal) | – | event stream between services |

Every Go service has a `GET /health` endpoint.

## Sign-in and access control

```mermaid
flowchart LR
  B[Browser] -- httpOnly cookies --> F[frontend]
  F -- /auth/login, /auth/refresh --> A[auth-service]
  A -- /internal/verify-credentials --> U[user-service]
  F -- Authorization: Bearer JWT --> P[post-service] & U & M[message-service] & N[notification-service]
```

- **auth-service** issues a 15-minute access token (JWT, HS256) and a 30-day refresh token. It stores only SHA-256 hashes of refresh tokens and rotates them on every refresh; replaying an old one ends that login. Passwords (bcrypt) stay in user-service, which checks them for auth-service on an internal route guarded by `INTERNAL_API_TOKEN`.
- **Every service** checks the token with the shared `JWT_SECRET` (`go-services/internal/auth`) and takes the acting user from it, never from the request body. You can only post, comment, like, follow, message and delete as yourself, and only delete your own content (a post's author may also delete comments on it).
- Reads of posts, comments and profiles are public. Messages and notifications need a token.
- **Frontend**: `/login` and `/register` set two httpOnly cookies. `proxy.ts` refreshes the access token shortly before it expires and sends signed-out visitors to `/login`. Seeded accounts (e.g. `dara@goghi.dev`) use the password `password123`.
- Login is limited to 5 failed attempts per email per 15 minutes (in memory, per auth-service instance).

## Notifications and events

post-service and user-service publish events to NATS JetStream after a successful write (`post.liked`, `post.commented`, `comment.replied`, `user.followed`). notification-service reads them with a durable consumer, so events published while it is down are delivered when it comes back, and stores one row per event (duplicates are ignored by event id). Publishing is best effort: if NATS is down the request still succeeds and the event is logged as lost. Without `NATS_URL` a service runs without events.

## Run locally with Docker

```bash
cd go-services
cp .env.example .env
docker compose up --build
```

Then open http://localhost:3000 and sign in as `dara@goghi.dev` / `password123`, or create an account.

- Every service uses its own cloud Postgres (URLs in `.env`). Load tables and seed data once per
  database with `go run ./cmd/migrate -service <auth|user|post|message|notification|search>`
  from `go-services` (no `psql` needed; see [docs/deploy/databases.md](docs/deploy/databases.md)).
- Photos go to the Cloudflare R2 bucket when the `R2_*` vars are set, otherwise to a local volume.
- `docker compose down -v` removes the local volumes (NATS, local photos); cloud data is untouched.
- To run the published images instead of building, set `DOCKERHUB_USERNAME` and `TAG` in `.env`, then `docker compose pull && docker compose up`

## Run without Docker (development)

```bash
# Go services (each needs DATABASE_URL pointing at its Postgres, and JWT_SECRET;
# user-service and auth-service also need INTERNAL_API_TOKEN; set NATS_URL for events)
cd go-services && go run ./services/user-service/cmd

# Frontend
cd frontend && cp .env.example .env.local && npm install && npm run dev
```

## Logging and metrics

Every Go service writes one JSON log line per request (`docker compose logs -f post-service`) and exposes Prometheus metrics at `GET /metrics`. For a Grafana dashboard, run `docker compose --profile monitoring up -d --build` and open http://localhost:3001. Details: [docs/observability.md](docs/observability.md).

## Deploy online (free)

Step-by-step guides for hosting every service and database on free plans are in [docs/deploy](docs/deploy/README.md).

## CI/CD

The pipeline is in `.github/workflows/ci-cd.yml`.

```mermaid
flowchart LR
  A[push / pull request] --> B[Go: vet, test, build]
  A --> C[Frontend: lint, build]
  B --> D[Compose smoke test<br/>start the stack, check every /health]
  C --> D
  D -->|main or v* tag only| E[Build and push 6 images<br/>to Docker Hub]
  E --> F[Deploy]
```

- **CI** runs on every push and pull request: `go vet`, `go test -race`, `go build`, frontend lint and build, then a smoke test that starts the whole stack with Docker Compose, calls each service, and checks login, access control and that a like reaches notification-service through NATS.
- **CD** runs only for `main` and version tags (`v1.0.0`). It pushes `post-service`, `user-service`, `message-service`, `auth-service`, `notification-service` and `frontend` to Docker Hub as `<user>/goghi-<service>`, tagged `latest`, the short commit SHA and the version.
- **Deploy** is a placeholder step that the cloud deployment plugs into.

### Required GitHub secrets

Settings → Secrets and variables → Actions:

| Secret | Value |
|---|---|
| `DOCKERHUB_USERNAME` | Docker Hub username |
| `DOCKERHUB_TOKEN` | Docker Hub access token (Account settings → Personal access tokens, read and write) |
