package session

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/SeaHuyty/goghi/internal/auth"
)

type fakeUsers struct {
	byEmail map[string]string
	created []string
}

func (f *fakeUsers) Create(_ context.Context, name, email, password string) (*User, error) {
	if _, ok := f.byEmail[email]; ok {
		return nil, ErrEmailTaken
	}
	f.byEmail[email] = password
	f.created = append(f.created, email)
	return &User{ID: "id-" + email, Name: name, Email: email}, nil
}

func (f *fakeUsers) VerifyCredentials(_ context.Context, email, password string) (*User, error) {
	if pw, ok := f.byEmail[email]; ok && pw == password {
		return &User{ID: "id-" + email, Email: email}, nil
	}
	return nil, ErrInvalidCredentials
}

type fakeStore struct {
	tokens map[string]string
}

func (f *fakeStore) Create(_ context.Context, userID, _, token string, _ time.Time) error {
	f.tokens[token] = userID
	return nil
}

func (f *fakeStore) Rotate(_ context.Context, token, next string, _ time.Time, _ time.Duration) (string, error) {
	uid, ok := f.tokens[token]
	if !ok {
		return "", ErrInvalidRefreshToken
	}
	delete(f.tokens, token)
	f.tokens[next] = uid
	return uid, nil
}

func (f *fakeStore) RevokeFamily(_ context.Context, token string) error {
	delete(f.tokens, token)
	return nil
}

func newTestService(t *testing.T) (*Service, *fakeUsers, *auth.Signer) {
	t.Helper()
	signer, err := auth.NewSigner([]byte("0123456789abcdef0123456789abcdef"))
	if err != nil {
		t.Fatal(err)
	}
	users := &fakeUsers{byEmail: map[string]string{"dara@goghi.dev": "password123"}}
	return NewService(users, &fakeStore{tokens: map[string]string{}}, signer), users, signer
}

func TestLoginIssuesWorkingTokens(t *testing.T) {
	svc, _, signer := newTestService(t)
	ctx := context.Background()

	tok, err := svc.Login(ctx, "  DARA@goghi.dev ", "password123")
	if err != nil {
		t.Fatalf("Login: %v", err)
	}
	claims, err := signer.Verify(tok.AccessToken)
	if err != nil || claims.Subject != "id-dara@goghi.dev" {
		t.Fatalf("access token: claims %+v, err %v", claims, err)
	}

	next, err := svc.Refresh(ctx, tok.RefreshToken)
	if err != nil {
		t.Fatalf("Refresh: %v", err)
	}
	if next.RefreshToken == tok.RefreshToken || next.UserID != tok.UserID {
		t.Fatalf("refresh did not rotate: %+v", next)
	}
	if _, err := svc.Refresh(ctx, tok.RefreshToken); !errors.Is(err, ErrInvalidRefreshToken) {
		t.Fatalf("old refresh token still works: %v", err)
	}

	if err := svc.Logout(ctx, next.RefreshToken); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.Refresh(ctx, next.RefreshToken); !errors.Is(err, ErrInvalidRefreshToken) {
		t.Fatalf("refresh after logout: %v", err)
	}
}

func TestLoginLockout(t *testing.T) {
	svc, _, _ := newTestService(t)
	ctx := context.Background()
	for i := 0; i < maxFailedLogins; i++ {
		if _, err := svc.Login(ctx, "dara@goghi.dev", "wrong"); !errors.Is(err, ErrInvalidCredentials) {
			t.Fatalf("attempt %d: %v", i, err)
		}
	}
	if _, err := svc.Login(ctx, "dara@goghi.dev", "password123"); !errors.Is(err, ErrTooManyAttempts) {
		t.Fatalf("expected lockout, got %v", err)
	}
	svc.now = func() time.Time { return time.Now().Add(lockoutWindow + time.Second) }
	if _, err := svc.Login(ctx, "dara@goghi.dev", "password123"); err != nil {
		t.Fatalf("after lockout window: %v", err)
	}
}

func TestRegisterValidation(t *testing.T) {
	svc, users, _ := newTestService(t)
	ctx := context.Background()
	bad := []struct{ name, email, password string }{
		{"", "a@b.co", "password123"},
		{"A", "not-an-email", "password123"},
		{"A", "Name <a@b.co>", "password123"},
		{"A", "a@b.co", "short"},
		{"A", "a@b.co", string(make([]byte, 73))},
	}
	for _, in := range bad {
		if _, err := svc.Register(ctx, in.name, in.email, in.password); !errors.Is(err, ErrInvalidInput) {
			t.Errorf("Register(%q, %q): err = %v, want ErrInvalidInput", in.name, in.email, err)
		}
	}
	if len(users.created) != 0 {
		t.Fatalf("invalid input reached user-service: %v", users.created)
	}
	if _, err := svc.Register(ctx, "Dara", "dara@goghi.dev", "password123"); !errors.Is(err, ErrEmailTaken) {
		t.Fatalf("duplicate email: %v", err)
	}
	tok, err := svc.Register(ctx, "Lina", "Lina@goghi.dev", "password123")
	if err != nil || tok.User == nil || tok.User.Email != "lina@goghi.dev" {
		t.Fatalf("Register: %+v, %v", tok, err)
	}
}
