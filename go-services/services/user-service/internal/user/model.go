package user

import (
	"errors"
	"time"
)

var (
	ErrNotFound     = errors.New("user not found")
	ErrInvalidInput = errors.New("name, email and password are required")
	ErrEmailTaken   = errors.New("email already in use")
	ErrForbidden    = errors.New("you can only change your own account")

	ErrInvalidCredentials = errors.New("invalid email or password")
)

type User struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	Bio       string    `json:"bio"`
	ImageURL  string    `json:"image_url"`
	Email     string    `json:"email"`
	Password  string    `json:"-"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type UserInput struct {
	Name     string `json:"name"`
	Bio      string `json:"bio"`
	ImageURL string `json:"image_url"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

type CredentialsInput struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// UserSummary is the public subset of a user returned by search (no email or bio).
type UserSummary struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	ImageURL string `json:"image_url"`
}
