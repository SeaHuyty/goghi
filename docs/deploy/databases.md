# Creating the 3 free databases (Neon, Supabase, Aiven)

Written for: Huyty. Checked against the providers' docs in December 2026.
Each Go service has its own PostgreSQL database and reads one env var, `DATABASE_URL`.

| Service | Provider | Env var on the service | Suggested GitHub secret name | URL to use for the app | URL to use for `migrate.sh` |
|---|---|---|---|---|---|
| user-service | **Neon** | `DATABASE_URL` | `USER_DATABASE_URL` | Pooled (`-pooler` in host) | Direct (no `-pooler`) |
| post-service | **Supabase** | `DATABASE_URL` | `POST_DATABASE_URL` | **Session pooler** (port 5432 on `*.pooler.supabase.com`) | Session pooler |
| message-service | **Aiven** | `DATABASE_URL` | `MESSAGE_DATABASE_URL` | Service URI (custom port, not 5432) | Service URI |

Every URL must have `sslmode=require`. All three providers are free with **no credit card**.

## 0. Pick the region first (you cannot change it later)

Neon and Supabase regions are fixed once the project exists. Choose based on where the services run:

| Hosting | Hosting region | Neon region | Supabase region |
|---|---|---|---|
| Render | Singapore | `AWS Asia Pacific (Singapore)` (`aws-ap-southeast-1`) | `Southeast Asia (Singapore)` (`ap-southeast-1`) |
| Railway | Southeast Asia (Singapore) | Singapore | Singapore |
| Koyeb (free instance) | Frankfurt **or** Washington, D.C. only | Frankfurt (`aws-eu-central-1`) or US East N. Virginia (`aws-us-east-1`) | Central EU Frankfurt (`eu-central-1`) or East US N. Virginia (`us-east-1`) |

Aiven Free: **you cannot choose the cloud or region**; Aiven picks it. Expect some extra latency for message-service.

## 1. user-service → Neon

1. Go to <https://console.neon.tech> and sign up (GitHub/Google/email). No card needed.
2. **Create project**: name `goghi-user`, Postgres version: the default, **Region**: see the table in step 0. Click **Create**.
3. Database: the default `neondb` is fine (or create `user_service_db` under **Databases**).
4. Click **Connect** (top nav). In the dialog:
   - **Connection pooling ON** → copy this URL for the **app** (host contains `-pooler`).
   - **Connection pooling OFF** → copy this URL for **migrations** (direct host).
5. Format (Neon adds the SSL params for you; keep them):
   ```
   postgresql://neondb_owner:PASSWORD@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
   ```
   pgx v5.13 (our version) understands both `sslmode` and `channel_binding`.
6. Run migrations with the **direct** URL (step 4 below).

Neon facts that matter:
- Free plan: 100 projects, 100 CU-hours compute per project per month, 1 GB storage per project.
- **Scales to zero after 5 minutes idle; cannot be disabled on Free.** The next query wakes it in a few hundred ms. The first request after a quiet period is slower; this is normal.
- Pooled vs direct: the pooler is PgBouncer in **transaction mode**. It supports protocol-level prepared statements (what pgx uses by default), so the app works on the pooled URL. Neon recommends the **direct** URL for schema migrations.

## 2. post-service → Supabase

1. Go to <https://supabase.com/dashboard> and sign up (GitHub or email). No card needed.
2. **New project**: organization = your personal one, name `goghi-post`, **Database password**: click *Generate*, save it in a password manager. **Region**: see step 0. Click **Create new project** and wait ~2 minutes.
3. Click **Connect** at the top of the project page.
4. Choose **Session pooler** (not "Direct connection", not "Transaction pooler"), type **URI**. Copy it:
   ```
   postgresql://postgres.PROJECTREF:PASSWORD@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres
   ```
   Then append **`?sslmode=require`** (Supabase does not add it). The username really is `postgres.<project-ref>` on the pooler.
5. If the password has special characters (`@ : / ? # %`), URL-encode them, or regenerate a password with only letters and digits (Project Settings → Database → Reset database password).
6. Run migrations with this same URL (step 4 below).

Supabase gotchas (why Session pooler):
- **Direct connection (`db.<ref>.supabase.co:5432`) is IPv6-only on the Free plan** (IPv4 needs the paid add-on). **Render does not support outbound IPv6**, and Railway's docs say the same, so the direct URL fails with `network is unreachable`. The shared pooler is IPv4 on every plan.
- **Transaction pooler (port 6543) does not support prepared statements.** pgx caches prepared statements by default, so you would get random `prepared statement ... already exists / does not exist` errors. Use the **Session pooler (port 5432)**, which supports them. (Only if you are ever forced onto 6543: add `&default_query_exec_mode=exec` to the URL.)
- Free plan: 2 active projects, 500 MB database. **Projects are paused after 7 days of low activity.** You get a warning email about a week before. Fix: open the dashboard and click **Resume project** (data is kept). Visit the project or send traffic before a demo.

## 3. message-service → Aiven

1. Go to <https://console.aiven.io/signup> and sign up. No card needed. One free PostgreSQL service per organization.
2. In your project: **Services → Create service → PostgreSQL®**.
3. **Service tier: Free**. Cloud/region are chosen by Aiven on Free. Name: `goghi-message` (cannot be renamed later). Click **Create service**; wait until status is **Running** (a few minutes).
4. On the service **Overview** page, under **Connection information**, copy the **Service URI** (click the eye/copy icon to include the password):
   ```
   postgres://avnadmin:PASSWORD@goghi-message-yourproject.e.aivencloud.com:12691/defaultdb?sslmode=require
   ```
   **The port is NOT 5432** (it is a random 5-digit port). Keep `sslmode=require`.
5. Run migrations right away (step 4 below).

Aiven Free limits: 1 CPU, 1 GB RAM, 1 GB disk, single node, **max 20 connections**, **no connection pooling**, no static IP, no SLA. Aiven **may power off** a free service that has no usage in its first few hours, or no ongoing activity (you get an email first). If it is off, open the console and power it on.

## 4. Run the migrations (once per database)

Needs `psql` 14+ on your machine (`sudo apt install postgresql-client`, or `brew install libpq` on macOS; on Windows use WSL).

```bash
cd goghi
# Paste the URL when prompted; it is not shown and not saved in shell history.
read -rs DATABASE_URL && export DATABASE_URL

scripts/migrate.sh user --check     # connects and lists tables, changes nothing
scripts/migrate.sh user             # runs 0000N_*.up.sql in order, each file in one transaction
unset DATABASE_URL
```

Repeat with `post` (Supabase session pooler URL) and `message` (Aiven URI). The script records what it has applied, so after pulling new migrations (e.g. `00004_reposts_music_comment_images` for reposts, music and comment photos) just run `scripts/migrate.sh post` again: only the new file runs.

**Local Docker databases** run the migration files only when their volume is first created. To add a new file to an existing local database without losing data:

```bash
cd go-services
docker compose exec -T postgres-post-service psql -U postgres -d post_service_db \
  < services/post-service/internal/database/migrations/00004_reposts_music_comment_images.up.sql
```

Expected output of `migrate.sh`:

```
Service : user-service
Database: postgresql://neondb_owner:****@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
Server  : PostgreSQL 17.x
  apply  00001_init_schema.up.sql
  apply  00002_seed_mock_data.up.sql
Done: 2 applied, 0 skipped.
```

Re-running is safe: applied files are recorded in table `goghi_schema_migrations` and skipped. A DB that already has data but no record is refused. Do **not** use `--force` unless you want duplicate seed data (the message seed is not idempotent).

## 5. Put the URLs in the hosting platform

For each service on Render / Koyeb / Railway: **Environment → Add variable** `DATABASE_URL` = the "app" URL from the table at the top. Redeploy, then check the log line `Connected to the database successfully!`.

Connection budget: our services use `database/sql` with no pool limit. Aiven allows only 20 connections. Keep each service at 1 instance.

## Security

- **Never paste a connection string (or password) in chat, Discord, issues, commits, or screenshots.** It contains the password.
- Put it **only** in the hosting platform's environment variables and in GitHub → Settings → Secrets and variables → Actions.
- If a URL leaks: reset the password (Neon: Roles → Reset password; Supabase: Settings → Database → Reset password; Aiven: Users → Reset password), then update the env vars.
