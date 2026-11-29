package main

import (
	"fmt"
	"log"
	"net/http"

	"github.com/SeaHuyty/goghi/services/message-service/internal/conversation"
	"github.com/SeaHuyty/goghi/services/message-service/internal/database"
	"github.com/SeaHuyty/goghi/services/message-service/internal/message"
)

func main() {
	db, err := database.ConnectToDatabase()
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("Message Service is up!"))
	})
	conversation.RegisterRoutes(mux, conversation.NewHandler(conversation.NewService(db)))
	message.RegisterRoutes(mux, message.NewHandler(message.NewService(db)))

	fmt.Println("Message Service is running on port 8083...")
	if err := http.ListenAndServe(":8083", mux); err != nil {
		log.Fatal(err)
	}
}
