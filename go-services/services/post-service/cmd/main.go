package main

import (
	"log"
	"log/slog"
	"net/http"
	"os"

	"github.com/SeaHuyty/goghi/internal/observability"

	"github.com/SeaHuyty/goghi/services/post-service/internal/comment"
	"github.com/SeaHuyty/goghi/services/post-service/internal/database"
	"github.com/SeaHuyty/goghi/services/post-service/internal/image"
	"github.com/SeaHuyty/goghi/services/post-service/internal/like"
	"github.com/SeaHuyty/goghi/services/post-service/internal/post"
)

// envOr returns the environment variable key, or fallback when it is unset.
func envOr(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func main() {
	obs := observability.New("post-service") // JSON logs + Prometheus metrics
	slog.SetDefault(obs.Logger)

	db, err := database.ConnectToDatabase()
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	mux := http.NewServeMux()
	mux.Handle("GET /metrics", obs.MetricsHandler())
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("Post Service is up!"))
	})
	post.RegisterRoutes(mux, post.NewHandler(post.NewService(db)))
	comment.RegisterRoutes(mux, comment.NewHandler(comment.NewService(db)))
	like.RegisterRoutes(mux, like.NewHandler(like.NewService(db)))
	image.RegisterRoutes(mux, image.NewHandler(image.NewService(db)))

	uploader, err := image.NewUploader(
		envOr("UPLOAD_DIR", "uploads"),
		envOr("PUBLIC_BASE_URL", "http://localhost:8081"),
	)
	if err != nil {
		log.Fatal(err)
	}
	image.RegisterUploadRoutes(mux, uploader)

	slog.Info("post-service listening", "port", 8081)
	if err := http.ListenAndServe(":8081", obs.Middleware(mux)); err != nil {
		log.Fatal(err)
	}
}
