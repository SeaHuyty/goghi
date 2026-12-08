# Hosting the services (Render, Koyeb, Railway) and the frontend (Vercel)

Written for: Huyty. Checked against the platforms' docs in December 2026.
Do [databases.md](databases.md) first: you need the 3 `DATABASE_URL`s.

| Part | Platform (free) | Image on Docker Hub | Port | Sleeps after | Wake-up | Public URL looks like | CI secret |
|---|---|---|---|---|---|---|---|
| user-service | Render, Free instance | `docker.io/<user>/goghi-user-service:latest` | 8082 (set `PORT=8082`) | 15 min idle | ~1 min | `https://goghi-user-service.onrender.com` | `RENDER_DEPLOY_HOOK_USER_SERVICE` |
| post-service | Koyeb, Free instance (Frankfurt or Washington, D.C.) | `docker.io/<user>/goghi-post-service:latest` | 8081 (Exposed ports) | 1 h idle | a few seconds + app start | `https://<app>-<org>.koyeb.app` | `KOYEB_TOKEN` |
| message-service | Railway, Free plan | `<user>/goghi-message-service:latest` | 8083 (domain target port) | 5-10 min idle | a few seconds | `https://<name>.up.railway.app` | `RAILWAY_TOKEN` |
| frontend | Vercel, Hobby | built from Git, root `frontend` | - | never (serverless) | - | `https://<project>.vercel.app` | none (Vercel deploys on push) |

`<user>` = the value of the `DOCKERHUB_USERNAME` secret. The 3 service images on Docker Hub must stay **public**: Railway pulls private images only on its paid Pro plan.

## 1. user-service → Render

1. Sign up at <https://dashboard.render.com> (GitHub login is easiest). Render may ask for a card "for verification"; Free instances are not charged.
2. **+ New → Web Service**. Under **Source Code** choose **Existing Image**.
3. **Image URL**: `docker.io/<user>/goghi-user-service:latest`. Type it **exactly in this full form** (with `docker.io/`): CI deploys a specific tag and Render rejects it if the rest of the URL differs. Click **Connect**.
4. **Name** `goghi-user-service`, **Region** Singapore (same as the Neon DB, see databases.md step 0), **Instance type: Free**.
5. **Environment Variables**:
   - `DATABASE_URL` = the Neon pooled URL.
   - `PORT` = `8082`. Render routes traffic to `$PORT` (default 10000); our service is hard-coded to 8082, so we tell Render.
6. Click **Deploy Web Service**. Wait for `Live`, open the URL shown under the service name + `/health` → `User Service is up!`.
7. **For CI**: service **Settings → Deploy Hook** → copy the URL (`https://api.render.com/deploy/srv-...?key=...`). It is a secret.

## 2. post-service → Koyeb

1. Sign up at <https://app.koyeb.com>. **Koyeb requires a credit card** (it places a $29 pre-authorization hold and cancels it right away). When asked for a plan pick **Starter** (pay-per-use, $0 if you only use the free instance), **not Pro** ($29/month). Only **one Free instance per organization**: don't create a second service.
2. **Create Web Service → Docker**. Image: `docker.io/<user>/goghi-post-service:latest`.
3. **Instance**: **Free**. **Region**: **Frankfurt** or **Washington, D.C.** (only these two for Free; use the one next to the Supabase DB).
4. **Environment variables**: `DATABASE_URL` = the post DB URL, plus the five `R2_*` vars (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL`). Photos are then stored in the R2 bucket and served from `R2_PUBLIC_URL/uploads/...`, so redeploys keep them. Without the `R2_*` vars the service falls back to the instance's disk (`PUBLIC_BASE_URL/uploads/...`), and **a redeploy deletes uploaded photos**.
5. **Exposed ports**: change the default `8000` to **`8081`**, protocol HTTP, path `/`. (Health checks: the default TCP check on 8081 is fine; optionally switch to HTTP `GET /health`.)
6. **App name** `goghi`, **Service name** `post-service` → the CLI name is `goghi/post-service` (CI default). If you choose other names, set the repo variable `KOYEB_SERVICE` to `<app>/<service>`.
7. **Deploy**. When healthy, copy the public `*.koyeb.app` URL from the service page and check `/health`.
8. **For CI**: open <https://app.koyeb.com/user/settings/api> (account settings → **API**) → create an API access token named `github-actions`. Copy it.

## 3. message-service → Railway

Railway's Free plan **can** run a public Docker Hub image (private registries need Pro). Limits: $5 of usage per month, 1 project, 3 services, 0.5 GB RAM per service, no card. Services sleep when idle; if the credit runs out the service stops until next month (see Fallback).

1. Sign up at <https://railway.com> with GitHub. **New Project → Empty project**.
2. In the project click **New** (or Ctrl/Cmd+K → "new service") → **Docker Image** → `<user>/goghi-message-service:latest` (Docker Hub short form, no `docker.io/`). Rename the service to `message-service` (CI default; otherwise set repo variable `RAILWAY_SERVICE` to its name).
3. **Variables → New Variable**: `DATABASE_URL` = the Aiven Service URI. Railway deploys after you click **Deploy** / apply changes.
4. **Settings → Networking → Public Networking → Generate Domain**. Railway proposes the detected port; make sure the **target port is `8083`** (edit with the pencil icon). You get `https://<name>.up.railway.app`; check `/health`.
5. Region: Free plan cannot pick a region; check **Settings → Deploy → Regions** to see which one it uses (ideally close to the Aiven DB).
6. **For CI**: project **Settings → Tokens → Create token** (environment `production`). This is a **project token** → secret `RAILWAY_TOKEN`. (Not an account token.)

**Fallback if Railway is a problem** (credit used up, sign-up blocked): deploy message-service on **Render** exactly like section 1 (image `docker.io/<user>/goghi-message-service:latest`, `PORT=8083`). Both Render free services share the 750 free hours per month, which is enough because sleeping services use no hours. Put its deploy hook in secret `RENDER_DEPLOY_HOOK_MESSAGE_SERVICE` and delete `RAILWAY_TOKEN`; CI handles the rest.

## 4. Frontend → Vercel

1. Sign up at <https://vercel.com> with GitHub (Hobby). **Add New → Project → Import** the `goghi` repo.
2. **Root Directory**: click **Edit** → `frontend`. Framework preset: **Next.js** (auto-detected).
3. **Environment Variables** (Production and Preview), **no trailing slash**:
   - `USER_SERVICE_URL` = Render URL
   - `POST_SERVICE_URL` = Koyeb URL
   - `MESSAGE_SERVICE_URL` = Railway URL
   - (`CURRENT_USER_ID` is no longer used: people sign up and log in. Demo account: `dara@goghi.dev` / `password123`.)
   - `AUTH_SERVICE_URL`, `NOTIFICATION_SERVICE_URL` = the auth-service and notification-service URLs
   - The Go services additionally need `JWT_SECRET` (all of them, same value), `INTERNAL_API_TOKEN` (user-service and auth-service) and `NATS_URL` (post, user, notification). Hosting for auth-service, notification-service and NATS is not covered by this guide yet.
4. **Deploy**. Vercel then redeploys by itself on every push (production on `main`, previews on other branches).
5. Env var changes apply **only to new deployments**: after editing one, **Deployments → ⋯ → Redeploy**.
6. Optional: **Settings → Functions → Function Regions**: the default is Washington, D.C. (`iad1`); Hobby allows one region. The frontend calls the services from the server, so pick the region closest to most of them (e.g. `sin1` Singapore if Render/Railway are in Asia).

## 5. GitHub secrets and variables

Repo → **Settings → Secrets and variables → Actions**. The `deploy` job uses the `production` environment, so repository-level values work (environment-level ones too).

**Secrets** (each deploy step is skipped with a notice until its secret exists):

| Secret | Value / where to find it |
|---|---|
| `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN` | already set (used by `publish`) |
| `RENDER_DEPLOY_HOOK_USER_SERVICE` | Render → user-service → Settings → Deploy Hook |
| `KOYEB_TOKEN` | Koyeb → <https://app.koyeb.com/user/settings/api> → API access token |
| `RAILWAY_TOKEN` | Railway → project Settings → Tokens (project token) |
| `RENDER_DEPLOY_HOOK_MESSAGE_SERVICE` | only for the Railway fallback |

**Variables** (Variables tab; used by the smoke test, skipped if missing):

| Variable | Value |
|---|---|
| `USER_SERVICE_URL` | Render URL, e.g. `https://goghi-user-service.onrender.com` |
| `POST_SERVICE_URL` | Koyeb `*.koyeb.app` URL |
| `MESSAGE_SERVICE_URL` | Railway `*.up.railway.app` URL |
| `FRONTEND_URL` | Vercel production URL (optional) |
| `KOYEB_SERVICE` | optional, default `goghi/post-service` |
| `RAILWAY_SERVICE` | optional, default `message-service` |

What CI does on a push to `main`: `publish` pushes `goghi-<service>:latest` and `:sha-<7 chars>`; then `deploy`:
- **Render**: calls the deploy hook with `imgURL=docker.io/<user>/goghi-user-service:sha-xxxxxxx` (falls back to the plain hook if Render rejects the URL).
- **Koyeb**: `koyeb services update goghi/post-service --docker docker.io/<user>/goghi-post-service:sha-xxxxxxx --wait` (falls back to `koyeb services redeploy`).
- **Railway**: `railway redeploy --service message-service --yes`, which pulls `:latest` again.
- **Smoke test**: `GET <url>/health` for each service (and `/` for the frontend), retrying for 3 minutes because sleeping services must wake up.

## 6. Before the live demo

| Platform | Free-plan behaviour | What to do |
|---|---|---|
| Render | Sleeps after 15 min without traffic, ~1 min to wake. 750 free hours/month per workspace (shared by all free services; sleeping ones don't count). May restart at any time. | Open `/health` 5 min before. |
| Koyeb | One free instance per organization (0.1 vCPU, 512 MB). Scales to zero after 1 h without traffic (cannot be disabled), wakes in seconds. | Open `/health` before. |
| Railway | $5 credit/month, then services stop until the next month. Sleeps after 5-10 min without traffic. | Check **Usage** the day before; open `/health` before. |
| Vercel | Hobby is for **personal / non-commercial use** only (fine for a school project). Runtime logs kept 1 h. | Nothing. |
| Databases | Neon scales to zero, Supabase pauses after 7 idle days, Aiven may power off an idle service (see databases.md). | Check each dashboard the day before. |

Warm-up, 5 minutes before presenting (run until all print 200):

```bash
for u in "$USER_SERVICE_URL" "$POST_SERVICE_URL" "$MESSAGE_SERVICE_URL"; do
  curl -s -o /dev/null -w "%{http_code} $u\n" --max-time 90 "$u/health"
done
```

Then open the Vercel site once and click through the feed and messages so every service and database is awake. Keep a tab open and refresh it now and then: Railway sleeps after only a few idle minutes.
