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

	"github.com/SeaHuyty/goghi/internal/auth"
	"github.com/SeaHuyty/goghi/internal/events"
	"github.com/SeaHuyty/goghi/internal/observability"

	database "github.com/SeaHuyty/goghi/services/user-service/internal/database"
	"github.com/SeaHuyty/goghi/services/user-service/internal/follow"
	"github.com/SeaHuyty/goghi/services/user-service/internal/user"
)

func main() {
	obs := observability.New("user-service")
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

	pub, closeEvents, err := events.PublisherFromEnv(ctx, "user-service", obs.Logger)
	if err != nil {
		log.Fatal(err)
	}
	defer closeEvents()

	mux := http.NewServeMux()
	mux.Handle("GET /metrics", obs.MetricsHandler())
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("User Service is up!"))
	})
	user.RegisterRoutes(mux, user.NewHandler(user.NewService(db), internalToken))
	follow.RegisterRoutes(mux, follow.NewHandler(follow.NewService(db), pub))

	public := func(r *http.Request) bool {
		return auth.ReadsArePublic(r) || (r.Method == http.MethodPost && r.URL.Path == "/users")
	}

	port := cmp.Or(os.Getenv("PORT"), "8082")
	slog.Info("user-service listening", "port", port)
	if err := http.ListenAndServe(":"+port, obs.Middleware(signer.Middleware(public, mux))); err != nil {
		log.Fatal(err)
	}
}
