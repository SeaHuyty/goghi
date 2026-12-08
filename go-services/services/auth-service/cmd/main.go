package main

import (
	"cmp"
	"context"
	"log"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/SeaHuyty/goghi/internal/auth"
	"github.com/SeaHuyty/goghi/internal/observability"

	"github.com/SeaHuyty/goghi/services/auth-service/internal/database"
	"github.com/SeaHuyty/goghi/services/auth-service/internal/session"
)

func envOr(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func main() {
	obs := observability.New("auth-service")
	slog.SetDefault(obs.Logger)

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	signer, err := auth.SignerFromEnv()
	if err != nil {
		log.Fatal(err)
	}
	internalToken, err := auth.InternalTokenFromEnv()
	if err != nil {
		log.Fatal(err)
	}

	db, err := database.ConnectToDatabase()
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	store := session.NewPostgresStore(db)
	users := session.NewUserServiceClient(envOr("USER_SERVICE_URL", "http://localhost:8082"), internalToken)
	svc := session.NewService(users, store, signer)

	go cleanExpiredTokens(ctx, store)

	mux := http.NewServeMux()
	mux.Handle("GET /metrics", obs.MetricsHandler())
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("Auth Service is up!"))
	})
	session.RegisterRoutes(mux, session.NewHandler(svc))

	port := cmp.Or(os.Getenv("PORT"), "8084")
	slog.Info("auth-service listening", "port", port)
	if err := http.ListenAndServe(":"+port, obs.Middleware(mux)); err != nil {
		log.Fatal(err)
	}
}

func cleanExpiredTokens(ctx context.Context, store *session.PostgresStore) {
	t := time.NewTicker(time.Hour)
	defer t.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-t.C:
			if n, err := store.DeleteExpired(ctx); err != nil {
				slog.Error("delete expired refresh tokens", "error", err)
			} else if n > 0 {
				slog.Info("deleted expired refresh tokens", "count", n)
			}
		}
	}
}
