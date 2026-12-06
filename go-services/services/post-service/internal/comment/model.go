package comment

import "time"

type Comment struct {
	ID         string    `json:"id"`
	PostID     string    `json:"post_id"`
	UserID     string    `json:"user_id"`
	Content    string    `json:"content"`
	ImageURL   *string   `json:"image_url"`
	ParentID   *string   `json:"parent_id"`
	ReplyCount int       `json:"reply_count"`
	CreatedAt  time.Time `json:"created_at"`
}

type Input struct {
	UserID   string `json:"user_id"`
	Content  string `json:"content"`
	ImageURL string `json:"image_url"`
	ParentID string `json:"parent_id"`
}
