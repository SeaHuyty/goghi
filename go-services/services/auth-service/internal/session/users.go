package session

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/SeaHuyty/goghi/internal/auth"
	"github.com/SeaHuyty/goghi/internal/observability"
)

type User struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Email    string `json:"email"`
	ImageURL string `json:"image_url"`
}

type Users interface {
	Create(ctx context.Context, name, email, password string) (*User, error)
	VerifyCredentials(ctx context.Context, email, password string) (*User, error)
}

type UserServiceClient struct {
	baseURL       string
	internalToken string
	http          *http.Client
}

func NewUserServiceClient(baseURL, internalToken string) *UserServiceClient {
	return &UserServiceClient{
		baseURL:       strings.TrimRight(baseURL, "/"),
		internalToken: internalToken,
		http:          &http.Client{Timeout: 5 * time.Second},
	}
}

func (c *UserServiceClient) Create(ctx context.Context, name, email, password string) (*User, error) {
	var u User
	status, msg, err := c.post(ctx, "/users", map[string]string{"name": name, "email": email, "password": password}, &u)
	if err != nil {
		return nil, err
	}
	switch status {
	case http.StatusCreated:
		return &u, nil
	case http.StatusConflict:
		return nil, ErrEmailTaken
	case http.StatusBadRequest:
		return nil, fmt.Errorf("%w: %s", ErrInvalidInput, msg)
	default:
		return nil, fmt.Errorf("user-service POST /users: status %d: %s", status, msg)
	}
}

func (c *UserServiceClient) VerifyCredentials(ctx context.Context, email, password string) (*User, error) {
	var u User
	status, msg, err := c.post(ctx, "/internal/verify-credentials", map[string]string{"email": email, "password": password}, &u)
	if err != nil {
		return nil, err
	}
	switch status {
	case http.StatusOK:
		return &u, nil
	case http.StatusUnauthorized:
		return nil, ErrInvalidCredentials
	default:
		return nil, fmt.Errorf("user-service verify-credentials: status %d: %s", status, msg)
	}
}

func (c *UserServiceClient) post(ctx context.Context, path string, body any, out any) (int, string, error) {
	data, err := json.Marshal(body)
	if err != nil {
		return 0, "", err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+path, bytes.NewReader(data))
	if err != nil {
		return 0, "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set(auth.InternalTokenHeader, c.internalToken)
	if id := observability.RequestID(ctx); id != "" {
		req.Header.Set(observability.RequestIDHeader, id)
	}
	res, err := c.http.Do(req)
	if err != nil {
		return 0, "", fmt.Errorf("call user-service: %w", err)
	}
	defer res.Body.Close()

	if res.StatusCode >= 200 && res.StatusCode < 300 {
		if err := json.NewDecoder(res.Body).Decode(out); err != nil {
			return 0, "", fmt.Errorf("decode user-service response: %w", err)
		}
		return res.StatusCode, "", nil
	}
	var e struct {
		Error string `json:"error"`
	}
	_ = json.NewDecoder(res.Body).Decode(&e)
	return res.StatusCode, e.Error, nil
}

var _ Users = (*UserServiceClient)(nil)

func errorsIsAny(err error, targets ...error) bool {
	for _, t := range targets {
		if errors.Is(err, t) {
			return true
		}
	}
	return false
}
