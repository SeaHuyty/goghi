package follow

import (
	"errors"
	"time"
)

var (
	ErrNotFound         = errors.New("follow relationship not found")
	ErrInvalidInput     = errors.New("invalid input")
	ErrAlreadyFollowing = errors.New("already following this user")
)

type Follower struct {
	ID         string    `json:"id"`
	UserID     string    `json:"user_id"`
	FollowerID string    `json:"follower_id"`
	CreatedAt  time.Time `json:"created_at"`
	Name       string    `json:"name"`
	ImageURL   string    `json:"image_url"`
}

type FollowInput struct {
	UserID     string `json:"user_id"`
	FollowerID string `json:"follower_id"`
}
