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

	"github.com/SeaHuyty/goghi/services/notification-service/internal/database"
	"github.com/SeaHuyty/goghi/services/notification-service/internal/notification"
)

func main() {
	obs := observability.New("notification-service")
	slog.SetDefault(obs.Logger)

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	signer, err := auth.SignerFromEnv()
	if err != nil {
		log.Fatal(err)
	}

	db, err := database.ConnectToDatabase()
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	svc := notification.NewService(db)

	nc, js, err := events.Connect(ctx, "notification-service")
	if err != nil {
		log.Fatal(err)
	}
	if nc == nil {
		slog.Warn("NATS_URL not set: no events will be consumed")
	} else {
		defer nc.Drain()
		cc, err := events.Consume(ctx, js, "notification-service", obs.Logger, svc.HandleEvent)
		if err != nil {
			log.Fatal(err)
		}
		defer cc.Stop()
		slog.Info("consuming events", "stream", events.StreamName)
	}

	mux := http.NewServeMux()
	mux.Handle("GET /metrics", obs.MetricsHandler())
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("Notification Service is up!"))
	})
	notification.RegisterRoutes(mux, notification.NewHandler(svc))

	port := cmp.Or(os.Getenv("PORT"), "8085")
	srv := &http.Server{Addr: ":" + port, Handler: obs.Middleware(signer.Middleware(auth.NothingIsPublic, mux))}
	go func() {
		<-ctx.Done()
		_ = srv.Shutdown(context.Background())
	}()

	slog.Info("notification-service listening", "port", port)
	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatal(err)
	}
}
