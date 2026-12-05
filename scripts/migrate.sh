#!/usr/bin/env bash
# Run a service's SQL migrations against a (cloud) PostgreSQL database.
#
# Usage:
#   scripts/migrate.sh <user|post|message> ["<DATABASE_URL>"] [--check] [--force]
#   DATABASE_URL="postgres://..." scripts/migrate.sh post
#
#   --check   only connect, print the server version and list tables; change nothing
#   --force   run files even if they are already recorded / the DB already has data
#             (WARNING: the seed files are NOT fully idempotent, e.g. message seed
#             inserts duplicate messages on a second run)
#
# Applied files are recorded in table public.goghi_schema_migrations, so running
# the script again only applies new files. A database that already has data but
# no record table (e.g. created by docker-compose initdb) is refused unless --force.
#
# Needs: psql (PostgreSQL client 14+). The URL is never printed (password masked).

set -euo pipefail

usage() {
  sed -n '2,18p' "$0" | sed 's/^# \{0,1\}//'
  exit "${1:-2}"
}

die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

# Replace the password in a postgres URL with ****.
mask_url() {
  printf '%s' "$1" | sed -E 's#^([a-zA-Z]+://[^:/@]+):[^@]*@#\1:****@#; s#([?&]password=)[^&]*#\1****#'
}

SERVICE=""
URL=""
CHECK=0
FORCE=0

for arg in "$@"; do
  case "$arg" in
    -h|--help) usage 0 ;;
    --check) CHECK=1 ;;
    --force) FORCE=1 ;;
    user|post|message)
      [[ -z "$SERVICE" ]] || die "service given twice"
      SERVICE="$arg" ;;
    postgres://*|postgresql://*)
      [[ -z "$URL" ]] || die "URL given twice"
      URL="$arg" ;;
    *) printf 'ERROR: unknown argument (not shown, it may contain a secret)\n\n' >&2; usage 2 ;;
  esac
done

[[ -n "$SERVICE" ]] || { printf 'ERROR: missing service (user|post|message)\n\n' >&2; usage 2; }
URL="${URL:-${DATABASE_URL:-}}"
[[ -n "$URL" ]] || die "no database URL: pass it as an argument or set DATABASE_URL"
command -v psql >/dev/null 2>&1 || die "psql not found (install the PostgreSQL client, e.g. 'sudo apt install postgresql-client' or 'brew install libpq')"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MIG_DIR="$ROOT/go-services/services/${SERVICE}-service/internal/database/migrations"
[[ -d "$MIG_DIR" ]] || die "migrations folder not found: $MIG_DIR"

# A table whose rows prove the DB was already migrated/seeded (for DBs without the record table).
case "$SERVICE" in
  user)    SENTINEL="users" ;;
  post)    SENTINEL="posts" ;;
  message) SENTINEL="conversations" ;;
esac

SAFE_URL="$(mask_url "$URL")"
export PGCONNECT_TIMEOUT="${PGCONNECT_TIMEOUT:-15}"
export PGAPPNAME="goghi-migrate"

# psql wrapper: quiet, stop on first error, no ~/.psqlrc.
pq() { psql "$URL" -X -q -v ON_ERROR_STOP=1 "$@"; }

echo "Service : ${SERVICE}-service"
echo "Database: ${SAFE_URL}"

if ! VERSION="$(pq -tA -c 'SHOW server_version' 2>&1)"; then
  # psql errors do not contain the password, but mask anything URL-like just in case.
  die "cannot connect: $(mask_url "$VERSION")"
fi
echo "Server  : PostgreSQL ${VERSION}"

if [[ "$CHECK" -eq 1 ]]; then
  echo "Tables in schema public:"
  pq -P footer=off -c "SELECT table_name AS table,
                         (xpath('/row/c/text()', query_to_xml(
                           format('SELECT count(*) AS c FROM public.%I', table_name), false, true, '')))[1]::text::bigint AS rows
                       FROM information_schema.tables
                       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
                       ORDER BY 1;"
  exit 0
fi

shopt -s nullglob
FILES=("$MIG_DIR"/*.up.sql)
shopt -u nullglob
[[ "${#FILES[@]}" -gt 0 ]] || die "no *.up.sql files in $MIG_DIR"
# Sort by file name (glob order is locale dependent).
mapfile -t FILES < <(printf '%s\n' "${FILES[@]}" | LC_ALL=C sort)

HAS_RECORD="$(pq -tA -c "SELECT to_regclass('public.goghi_schema_migrations') IS NOT NULL")"
if [[ "$HAS_RECORD" != "t" ]]; then
  SENTINEL_ROWS=0
  if [[ "$(pq -tA -c "SELECT to_regclass('public.${SENTINEL}') IS NOT NULL")" == "t" ]]; then
    SENTINEL_ROWS="$(pq -tA -c "SELECT count(*) FROM public.${SENTINEL}")"
  fi
  if [[ "$SENTINEL_ROWS" != "0" && "$FORCE" -ne 1 ]]; then
    die "table '${SENTINEL}' already has ${SENTINEL_ROWS} rows but no migration record exists.
       This DB looks already migrated; refusing to re-run the seed files (they would add duplicates).
       Use --force only if you know what you are doing."
  fi
  pq -c "CREATE TABLE IF NOT EXISTS public.goghi_schema_migrations (
           filename   TEXT PRIMARY KEY,
           applied_at TIMESTAMPTZ NOT NULL DEFAULT now())"
fi

APPLIED=0
SKIPPED=0
for f in "${FILES[@]}"; do
  name="$(basename "$f")"
  done_already="$(pq -tA -v fname="$name" <<'SQL'
SELECT EXISTS (SELECT 1 FROM public.goghi_schema_migrations WHERE filename = :'fname');
SQL
)"
  if [[ "$done_already" == "t" && "$FORCE" -ne 1 ]]; then
    echo "  skip   $name (already applied)"
    SKIPPED=$((SKIPPED + 1))
    continue
  fi
  echo "  apply  $name"
  # The file and its record row commit together, or not at all.
  if ! out="$(psql "$URL" -X -q -v ON_ERROR_STOP=1 --single-transaction -v fname="$name" \
                -f "$f" \
                -f - 2>&1 <<'SQL'
INSERT INTO public.goghi_schema_migrations (filename) VALUES (:'fname')
ON CONFLICT (filename) DO UPDATE SET applied_at = now();
SQL
)"; then
    printf '%s\n' "$(mask_url "$out")" >&2
    die "migration $name failed; it was rolled back (earlier files stay applied)"
  fi
  [[ -z "$out" ]] || printf '%s\n' "$out" | sed 's/^/         /'
  APPLIED=$((APPLIED + 1))
done

echo "Done: ${APPLIED} applied, ${SKIPPED} skipped."
