package message

import "time"

type Message struct {
	ID             string     `json:"id"`
	ConversationID string     `json:"conversation_id"`
	SenderID       string     `json:"sender_id"`
	Content        string     `json:"content"`
	CreatedAt      time.Time  `json:"created_at"`
	ReadAt         *time.Time `json:"read_at"`
}

type SendInput struct {
	SenderID string `json:"sender_id"`
	Content  string `json:"content"`
}

type ReadInput struct {
	UserID string `json:"user_id"`
}
