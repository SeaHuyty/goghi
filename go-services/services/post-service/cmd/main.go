package main

import (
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

	"github.com/SeaHuyty/goghi/services/post-service/internal/comment"
	"github.com/SeaHuyty/goghi/services/post-service/internal/database"
	"github.com/SeaHuyty/goghi/services/post-service/internal/image"
	"github.com/SeaHuyty/goghi/services/post-service/internal/like"
	"github.com/SeaHuyty/goghi/services/post-service/internal/post"
)

func envOr(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func main() {
	obs := observability.New("post-service")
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

	pub, closeEvents, err := events.PublisherFromEnv(ctx, "post-service", obs.Logger)
	if err != nil {
		log.Fatal(err)
	}
	defer closeEvents()

	mux := http.NewServeMux()
	mux.Handle("GET /metrics", obs.MetricsHandler())
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("Post Service is up!"))
	})
	post.RegisterRoutes(mux, post.NewHandler(post.NewService(db), pub))
	comment.RegisterRoutes(mux, comment.NewHandler(comment.NewService(db), pub))
	like.RegisterRoutes(mux, like.NewHandler(like.NewService(db), pub))
	image.RegisterRoutes(mux, image.NewHandler(image.NewService(db), pub))

	var uploader *image.Uploader
	r2, useR2, err := image.R2ConfigFromEnv(os.Getenv)
	if err != nil {
		log.Fatal(err)
	}
	if useR2 {
		uploader = image.NewRemoteUploader(image.NewR2Store(r2), r2.PublicURL)
		slog.Info("photo uploads go to R2", "bucket", r2.Bucket, "public_url", r2.PublicURL)
	} else {
		uploader, err = image.NewUploader(
			envOr("UPLOAD_DIR", "uploads"),
			envOr("SEED_UPLOAD_DIR", "services/post-service/internal/seed-images"),
			envOr("PUBLIC_BASE_URL", "http://localhost:8081"),
		)
		if err != nil {
			log.Fatal(err)
		}
	}
	image.RegisterUploadRoutes(mux, uploader)

	port := envOr("PORT", "8081")
	slog.Info("post-service listening", "port", port)
	if err := http.ListenAndServe(":"+port, obs.Middleware(signer.Middleware(auth.ReadsArePublic, mux))); err != nil {
		log.Fatal(err)
	}
}
