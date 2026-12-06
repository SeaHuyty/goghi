# goghi

A small social app built as microservices: a Next.js frontend and three Go services, each with its own PostgreSQL database.

| Service | Port | Database | Owns |
|---|---|---|---|
| frontend (Next.js) | 3000 | – | feed, post, profile and messages pages |
| post-service (Go) | 8081 | `post_service_db` | posts, comments and replies, likes, images |
| user-service (Go) | 8082 | `user_service_db` | users, follows |
| message-service (Go) | 8083 | `message_service_db` | conversations, messages |

Every Go service has a `GET /health` endpoint.

## Run locally with Docker

```bash
cd go-services
cp .env.example .env          # set your own passwords; .env is never committed
docker compose up --build     # first run creates the databases and seeds mock data
```

Then open http://localhost:3000.

- The databases are reachable only inside the Docker network. To open a shell:
  `docker compose exec postgres-user-service psql -U postgres -d user_service_db`
- To reset all data: `docker compose down -v`
- To run the published images instead of building, set `DOCKERHUB_USERNAME` and `TAG` in `.env`, then `docker compose pull && docker compose up`

## Run without Docker (development)

```bash
# Go services (each needs DATABASE_URL pointing at its Postgres)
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
  D -->|main or v* tag only| E[Build and push 4 images<br/>to Docker Hub]
  E --> F[Deploy]
```

- **CI** runs on every push and pull request: `go vet`, `go test -race`, `go build`, frontend lint and build, then a smoke test that starts the whole stack with Docker Compose and calls each service.
- **CD** runs only for `main` and version tags (`v1.0.0`). It pushes `post-service`, `user-service`, `message-service` and `frontend` to Docker Hub as `<user>/goghi-<service>`, tagged `latest`, the short commit SHA and the version.
- **Deploy** is a placeholder step that the cloud deployment plugs into.

### Required GitHub secrets

Settings → Secrets and variables → Actions:

| Secret | Value |
|---|---|
| `DOCKERHUB_USERNAME` | Docker Hub username |
| `DOCKERHUB_TOKEN` | Docker Hub access token (Account settings → Personal access tokens, read and write) |
