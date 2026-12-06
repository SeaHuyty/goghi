package main

import (
	"log"
	"log/slog"
	"net/http"

	"github.com/SeaHuyty/goghi/internal/auth"
	"github.com/SeaHuyty/goghi/internal/observability"

	"github.com/SeaHuyty/goghi/services/message-service/internal/conversation"
	"github.com/SeaHuyty/goghi/services/message-service/internal/database"
	"github.com/SeaHuyty/goghi/services/message-service/internal/message"
)

func main() {
	obs := observability.New("message-service")
	slog.SetDefault(obs.Logger)

	signer, err := auth.SignerFromEnv()
	if err != nil {
		log.Fatal(err)
	}

	db, err := database.ConnectToDatabase()
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	mux := http.NewServeMux()
	mux.Handle("GET /metrics", obs.MetricsHandler())
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("Message Service is up!"))
	})
	conversation.RegisterRoutes(mux, conversation.NewHandler(conversation.NewService(db)))
	message.RegisterRoutes(mux, message.NewHandler(message.NewService(db)))

	slog.Info("message-service listening", "port", 8083)
	if err := http.ListenAndServe(":8083", obs.Middleware(signer.Middleware(auth.NothingIsPublic, mux))); err != nil {
		log.Fatal(err)
	}
}
