package user

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"golang.org/x/crypto/bcrypt"

	"github.com/SeaHuyty/goghi/services/user-service/internal/jsonutil"
)

// ErrBadCredentials is returned for an unknown email and for a wrong password alike,
// so the response doesn't reveal which accounts exist.
var ErrBadCredentials = errors.New("invalid email or password")

type LoginInput struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// dummyHash is compared against when the email is unknown, so both failure cases
// take about the same time (no account enumeration by timing).
var dummyHash, _ = bcrypt.GenerateFromPassword([]byte("goghi-dummy-password"), bcrypt.DefaultCost)

// Authenticate returns the user whose email and password match.
func (s *Service) Authenticate(ctx context.Context, in LoginInput) (*User, error) {
	email := strings.ToLower(strings.TrimSpace(in.Email))
	if email == "" || in.Password == "" {
		return nil, ErrBadCredentials
	}

	var u User
	err := s.db.QueryRowContext(ctx,
		`SELECT id, name, COALESCE(bio, ''), COALESCE(image_url, ''), email, password, created_at, updated_at
		 FROM users WHERE email = $1`, email,
	).Scan(&u.ID, &u.Name, &u.Bio, &u.ImageURL, &u.Email, &u.Password, &u.CreatedAt, &u.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		_ = bcrypt.CompareHashAndPassword(dummyHash, []byte(in.Password))
		return nil, ErrBadCredentials
	}
	if err != nil {
		return nil, err
	}
	if bcrypt.CompareHashAndPassword([]byte(u.Password), []byte(in.Password)) != nil {
		return nil, ErrBadCredentials
	}
	u.Password = ""
	return &u, nil
}

// Login handles POST /auth/login: 200 with the user, or 401.
func (h *Handler) Login(w http.ResponseWriter, r *http.Request) {
	var in LoginInput
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&in); err != nil {
		jsonutil.WriteError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}
	u, err := h.svc.Authenticate(r.Context(), in)
	if errors.Is(err, ErrBadCredentials) {
		jsonutil.WriteError(w, http.StatusUnauthorized, err.Error())
		return
	}
	if err != nil {
		writeServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, u)
}

// hashIfSet hashes a new password, or returns "" to keep the current one.
func hashIfSet(password string) (string, error) {
	if password == "" {
		return "", nil
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	return string(hash), err
}
