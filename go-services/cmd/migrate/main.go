package main

import (
	"bufio"
	"context"
	"errors"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

type service struct {
	dir      string
	envKey   string
	sentinel string
}

var services = map[string]service{
	"auth":         {"services/auth-service/internal/database/migrations", "AUTH_SERVICE_DATABASE", "refresh_tokens"},
	"user":         {"services/user-service/internal/database/migrations", "USER_SERVICE_DATABASE", "users"},
	"post":         {"services/post-service/internal/database/migrations", "POST_SERVICE_DATABASE", "posts"},
	"message":      {"services/message-service/internal/database/migrations", "MESSAGE_SERVICE_DATABASE", "conversations"},
	"notification": {"services/notification-service/internal/database/migrations", "NOTIFICATION_SERVICE_DATABASE", "notifications"},
	"search":       {"../search-service/migrations", "SEARCH_SERVICE_VECTOR_DATABASE", "image_embeddings"},
}

func main() {
	name := flag.String("service", "", "auth | user | post | message | notification | search")
	envFile := flag.String("env", ".env", "file to read the database URL from when $DATABASE_URL is empty")
	check := flag.Bool("check", false, "only list tables and row counts")
	baseline := flag.Bool("baseline", false, "record every file as applied without running it (DB already migrated by hand)")
	force := flag.Bool("force", false, "run even if the DB has data but no record (seed files will add duplicates)")
	flag.Parse()

	svc, ok := services[*name]
	if !ok {
		fail("unknown or missing -service %q", *name)
	}
	url, err := databaseURL(*envFile, svc.envKey)
	if err != nil {
		fail("%v", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Minute)
	defer cancel()

	cfg, err := pgx.ParseConfig(url)
	if err != nil {
		fail("bad database URL in %s (not shown)", svc.envKey)
	}
	cfg.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol
	cfg.RuntimeParams["application_name"] = "goghi-migrate"
	conn, err := pgx.ConnectConfig(ctx, cfg)
	if err != nil {
		fail("cannot connect: %v", redact(err))
	}
	defer conn.Close(context.Background())

	var version string
	must(conn.QueryRow(ctx, "SHOW server_version").Scan(&version))
	fmt.Printf("Service : %s-service\nHost    : %s\nServer  : PostgreSQL %s\n", *name, cfg.Host, version)

	if *check {
		listTables(ctx, conn)
	} else {
		migrate(ctx, conn, svc, *baseline, *force)
	}
}

func migrate(ctx context.Context, conn *pgx.Conn, svc service, baseline, force bool) {
	files, err := filepath.Glob(filepath.Join(svc.dir, "*.up.sql"))
	if err != nil || len(files) == 0 {
		fail("no *.up.sql files in %s (run from the go-services folder)", svc.dir)
	}
	slices.Sort(files)

	if !tableExists(ctx, conn, "goghi_schema_migrations") {
		rows := int64(0)
		if tableExists(ctx, conn, svc.sentinel) {
			must(conn.QueryRow(ctx, fmt.Sprintf("SELECT count(*) FROM %q", svc.sentinel)).Scan(&rows))
		}
		if rows > 0 && !force && !baseline {
			fail("table %q already has %d rows but no migration record.\n"+
				"  The DB looks migrated; refusing to re-run the seed files (duplicates).\n"+
				"  If the DB matches every file, record them with -baseline.", svc.sentinel, rows)
		}
		_, err := conn.Exec(ctx, `CREATE TABLE IF NOT EXISTS goghi_schema_migrations (
			filename   TEXT PRIMARY KEY,
			applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`)
		must(err)
	}
	_, err = conn.Exec(ctx, "ALTER TABLE goghi_schema_migrations ENABLE ROW LEVEL SECURITY")
	must(err)

	applied, skipped := 0, 0
	for _, f := range files {
		name := filepath.Base(f)
		var done bool
		must(conn.QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM goghi_schema_migrations WHERE filename = $1)", name).Scan(&done))
		if done && !force {
			fmt.Printf("  skip     %s (already applied)\n", name)
			skipped++
			continue
		}
		if baseline {
			_, err := conn.Exec(ctx, "INSERT INTO goghi_schema_migrations (filename) VALUES ($1) ON CONFLICT DO NOTHING", name)
			must(err)
			fmt.Printf("  baseline %s (recorded, not run)\n", name)
			applied++
			continue
		}
		sql, err := os.ReadFile(f)
		must(err)
		fmt.Printf("  apply    %s", name)
		start := time.Now()
		if err := pgx.BeginFunc(ctx, conn, func(tx pgx.Tx) error {
			if _, err := tx.Conn().PgConn().Exec(ctx, string(sql)).ReadAll(); err != nil {
				return err
			}
			_, err := tx.Exec(ctx, `INSERT INTO goghi_schema_migrations (filename) VALUES ($1)
				ON CONFLICT (filename) DO UPDATE SET applied_at = now()`, name)
			return err
		}); err != nil {
			fmt.Println()
			fail("%s failed and was rolled back (earlier files stay applied): %v", name, redact(err))
		}
		fmt.Printf(" (%s)\n", time.Since(start).Round(time.Millisecond))
		applied++
	}
	fmt.Printf("Done: %d applied, %d skipped.\n", applied, skipped)
}

func listTables(ctx context.Context, conn *pgx.Conn) {
	rows, err := conn.Query(ctx, `SELECT table_name FROM information_schema.tables
		WHERE table_schema = current_schema() AND table_type = 'BASE TABLE' ORDER BY 1`)
	must(err)
	tables, err := pgx.CollectRows(rows, pgx.RowTo[string])
	must(err)
	if len(tables) == 0 {
		fmt.Println("No tables in the current schema.")
	}
	for _, t := range tables {
		var n int64
		must(conn.QueryRow(ctx, fmt.Sprintf("SELECT count(*) FROM %q", t)).Scan(&n))
		fmt.Printf("  %-26s %d rows\n", t, n)
	}
}

func tableExists(ctx context.Context, conn *pgx.Conn, table string) bool {
	var ok bool
	must(conn.QueryRow(ctx, "SELECT to_regclass(quote_ident(current_schema()) || '.' || quote_ident($1)) IS NOT NULL", table).Scan(&ok))
	return ok
}

func databaseURL(envFile, key string) (string, error) {
	if v := os.Getenv("DATABASE_URL"); v != "" {
		return v, nil
	}
	f, err := os.Open(envFile)
	if err != nil {
		return "", fmt.Errorf("no $DATABASE_URL and cannot read %s: %w", envFile, err)
	}
	defer f.Close()
	sc := bufio.NewScanner(f)
	for sc.Scan() {
		k, v, ok := strings.Cut(strings.TrimSpace(sc.Text()), "=")
		if ok && k == key {
			if v = strings.Trim(strings.TrimSpace(v), `"'`); v != "" {
				return v, nil
			}
		}
	}
	return "", errors.Join(sc.Err(), fmt.Errorf("%s is not set in %s", key, envFile))
}

var credentials = regexp.MustCompile(`://[^@\s/]+@`)

func redact(err error) string { return credentials.ReplaceAllString(err.Error(), "://****@") }

func must(err error) {
	if err != nil {
		fail("%v", redact(err))
	}
}

func fail(format string, args ...any) {
	fmt.Fprintf(os.Stderr, "ERROR: "+format+"\n", args...)
	os.Exit(1)
}
