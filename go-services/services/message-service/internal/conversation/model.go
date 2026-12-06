package conversation

import "time"

type Conversation struct {
	ID            string       `json:"id"`
	UserIDs       [2]string    `json:"user_ids"`
	OtherUserID   string       `json:"other_user_id"`
	LastMessage   *LastMessage `json:"last_message"`
	UnreadCount   int          `json:"unread_count"`
	CreatedAt     time.Time    `json:"created_at"`
	LastMessageAt time.Time    `json:"last_message_at"`
}

type LastMessage struct {
	ID        string    `json:"id"`
	SenderID  string    `json:"sender_id"`
	Content   string    `json:"content"`
	CreatedAt time.Time `json:"created_at"`
}

type OpenInput struct {
	UserID      string `json:"user_id"`
	OtherUserID string `json:"other_user_id"`
}
