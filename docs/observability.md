# Logging and metrics

All three Go services share one package, `go-services/internal/observability`, so they log and measure requests the same way. Each `cmd/main.go` adds three things: the logger, `GET /metrics`, and the middleware around the router.

```mermaid
flowchart LR
  fe["Frontend"] -->|X-Request-ID| svc["user / post / message service<br/>observability middleware"]
  svc -->|"JSON log line per request (stdout)"| logs["docker compose logs<br/>or the platform's log viewer"]
  prom["Prometheus :9090"] -->|"scrapes GET /metrics every 5 s"| svc
  graf["Grafana :3001<br/>dashboard 'goghi services'"] --> prom
```

## Request logs (log/slog, JSON)

One line per request on stdout, for example:

```json
{"time":"2026-12-05T17:18:06.27Z","level":"INFO","msg":"request","service":"post-service","request_id":"demo-req-1","method":"GET","path":"/posts","route":"GET /posts","status":200,"bytes":5843,"duration_ms":0.577,"remote_ip":"192.168.65.1","user_agent":"curl/8.7.1"}
```

- `level` follows the status: `INFO` for 2xx/3xx, `WARN` for 4xx, `ERROR` for 5xx. A panic is caught, answered with 500 and logged with its stack trace.
- `request_id` reuses the caller's `X-Request-ID` header, or a new one is created. It is returned in the response header too, so one request can be followed through the logs.
- `/health` and `/metrics` are not logged (health checks run every 10 seconds and would bury everything else).
- `LOG_LEVEL=debug|info|warn|error` changes the level (default `info`).

Read them:

```sh
docker compose logs -f post-service                       # live
docker compose logs post-service | grep '"level":"ERROR"' # only errors
docker compose logs user-service | grep 'demo-req-1'      # one request
```

On Render, Koyeb and Railway the same lines appear in each service's **Logs** tab, where they can be searched.

## Metrics (Prometheus)

`GET /metrics` on each service returns:

| Metric | Type | Labels | Meaning |
|---|---|---|---|
| `http_requests_total` | counter | service, method, route, status | requests handled |
| `http_request_duration_seconds` | histogram | service, method, route | time to answer (for p50/p95/p99) |
| `http_requests_in_flight` | gauge | service | requests being handled now |
| `go_*`, `process_*` | various | | goroutines, memory, CPU, GC |

`route` is the route pattern, such as `GET /users/{id}`, never the real path, so each user ID does not create a new time series. Paths with no route are counted as `unmatched`.

## Prometheus + Grafana (local)

```sh
cd go-services
docker compose --profile monitoring up -d --build
```

- Grafana: http://localhost:3001 opens the **goghi services** dashboard without login (admin login: `admin` / `GRAFANA_ADMIN_PASSWORD` from `.env`). Panels: services up, requests/s, 5xx error rate, p95 latency, requests by service and status, p50/p95/p99 latency per service, errors by route, busiest routes, in-flight requests, memory, goroutines, CPU. The **Service** drop-down filters by service.
- Prometheus: http://localhost:9090 (Status → Targets shows the 3 services as UP).
- Both listen on 127.0.0.1 only. Without `--profile monitoring` they don't start, so the normal stack and the CI smoke test stay light.

Config files: `go-services/monitoring/prometheus.yml` (scrape targets), `monitoring/grafana/provisioning/` (data source and dashboard loading), `monitoring/grafana/dashboards/goghi.json` (the dashboard).

### Demo script

1. Open the dashboard, then click around the site (feed, a post, messages): requests/s and latency move within 5–10 seconds.
2. `curl -i localhost:8082/users/abc`: the response has an `X-Request-ID`; the 5xx panel and "Errors by route" show it, and `docker compose logs user-service | grep <that id>` shows the `ERROR` line.
3. `docker compose stop message-service`: "Services up" turns red for message-service; `docker compose start message-service` brings it back.

## In the cloud

The deployed services expose the same `/metrics`, and their logs go to each platform's log viewer. Prometheus and Grafana run only locally, because the free plans can't host them. `/metrics` is public on the deployed services; it shows request counts and route patterns, no user data.

## CI

- `go test ./... -race` runs the middleware tests in `internal/observability`.
- The Compose smoke test checks that each service's `/metrics` returns `http_requests_total`, that a request's `X-Request-ID` shows up in the post-service logs, and that `promtool check config` accepts `monitoring/prometheus.yml`.
