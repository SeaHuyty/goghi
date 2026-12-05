# Deploying goghi for free

Each microservice runs on a **different platform** with its **own database provider**. If one provider has an outage or changes its free plan, only one service is affected, and the others keep working. It also shows the services are independent: they share no database and talk to each other only over HTTP.

```mermaid
flowchart LR
  user((Browser)) --> fe["Frontend<br/>Next.js on Vercel"]
  fe -->|HTTPS| us["user-service<br/>Render"]
  fe -->|HTTPS| ps["post-service<br/>Koyeb"]
  fe -->|HTTPS| ms["message-service<br/>Railway"]
  us --> db1[("Neon<br/>user_service_db")]
  ps --> db2[("Supabase<br/>post_service_db")]
  ms --> db3[("Aiven<br/>message_service_db")]

  gh["GitHub Actions"] -->|push images| hub[("Docker Hub")]
  hub -. pull image .-> us & ps & ms
  gh -. redeploy .-> us & ps & ms
```

| Part | Platform (free plan) | Database | Guide |
|---|---|---|---|
| user-service | Render | Neon | [platforms.md](platforms.md), [databases.md](databases.md) |
| post-service | Koyeb | Supabase | same |
| message-service | Railway | Aiven | same |
| frontend | Vercel | none | [platforms.md](platforms.md) |

## Order of work

1. **Databases:** create the 3 databases and load the tables and sample data: [databases.md](databases.md).
2. **Services:** create each service from its Docker Hub image and give it its `DATABASE_URL`: [platforms.md](platforms.md).
3. **Frontend:** deploy `frontend/` on Vercel with the 3 service URLs.
4. **CI/CD:** add the GitHub secrets and variables listed in [platforms.md](platforms.md). From then on, every push to `main` tests, builds, pushes the images to Docker Hub, redeploys all 3 services and checks their `/health` URLs.

## Free-plan trade-offs (say these in the presentation)

- **Services sleep when idle:** the first request after a quiet period can take up to a minute. **Open the site about 5 minutes before demoing.**
- **Databases scale to zero or pause:** Neon scales to zero after a few idle minutes and wakes on the next query. Supabase pauses a project after a week with no activity.
- **Small machines:** fine for a demo, not for real traffic. Every provider can be upgraded without changing code, because each service only needs a new `DATABASE_URL` or image.

## Security

Never paste connection strings, tokens or deploy hooks into chat or commit them. They go only into the platform's environment variables and GitHub **Settings → Secrets and variables → Actions**.
