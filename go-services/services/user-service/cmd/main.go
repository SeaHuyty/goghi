package main

import (
	"log"
	"log/slog"
	"net/http"

	"github.com/SeaHuyty/goghi/internal/observability"

	database "github.com/SeaHuyty/goghi/services/user-service/internal/database"
	"github.com/SeaHuyty/goghi/services/user-service/internal/follow"
	"github.com/SeaHuyty/goghi/services/user-service/internal/user"
)

func main() {
	obs := observability.New("user-service") // JSON logs + Prometheus metrics
	slog.SetDefault(obs.Logger)

	db, err := database.ConnectToDatabase()
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	mux := http.NewServeMux()
	mux.Handle("GET /metrics", obs.MetricsHandler())
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("User Service is up!"))
	})
	user.RegisterRoutes(mux, user.NewHandler(user.NewService(db)))
	follow.RegisterRoutes(mux, follow.NewHandler(follow.NewService(db)))

	slog.Info("user-service listening", "port", 8082)
	if err := http.ListenAndServe(":8082", obs.Middleware(mux)); err != nil {
		log.Fatal(err)
	}
}
