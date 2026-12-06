package post

import (
	"time"

	"github.com/SeaHuyty/goghi/services/post-service/internal/image"
)

type Post struct {
	ID           string        `json:"id"`
	Caption      string        `json:"caption"`
	UserID       string        `json:"user_id"`
	Images       []image.Image `json:"images"`
	LikeCount    int           `json:"like_count"`
	CommentCount int           `json:"comment_count"`
	RepostCount  int           `json:"repost_count"`
	RepostOf     *string       `json:"repost_of"`
	MusicURL     *string       `json:"music_url"`
	// Original is the post this one reposts (one level deep), when it still exists.
	Original *Post `json:"original,omitempty"`
	// Set only when the request carries an access token (the viewer).
	LikedByMe    *bool     `json:"liked_by_me,omitempty"`
	RepostedByMe *bool     `json:"reposted_by_me,omitempty"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type Input struct {
	Caption  string        `json:"caption"`
	UserID   string        `json:"user_id"`
	Images   []image.Input `json:"images"`
	MusicURL string        `json:"music_url"`
	RepostOf string        `json:"repost_of"`
}

// UndoRepostInput names the user whose plain repost is removed (taken from the access token).
type UndoRepostInput struct {
	UserID string
}
