package session

import (
	"context"
	"crypto/rand"
	"errors"
	"net/mail"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"github.com/SeaHuyty/goghi/internal/auth"
)

const (
	AccessTTL     = 15 * time.Minute
	RefreshTTL    = 30 * 24 * time.Hour
	RotationGrace = 30 * time.Second

	minPassword = 8
	maxPassword = 72

	maxFailedLogins = 5
	lockoutWindow   = 15 * time.Minute
	maxTrackedKeys  = 10_000
)

var (
	ErrInvalidInput        = errors.New("invalid input")
	ErrEmailTaken          = errors.New("email already in use")
	ErrInvalidCredentials  = errors.New("invalid email or password")
	ErrInvalidRefreshToken = errors.New("invalid or expired refresh token")
	ErrTooManyAttempts     = errors.New("too many failed logins, try again later")
)

type Tokens struct {
	AccessToken      string    `json:"access_token"`
	AccessExpiresAt  time.Time `json:"access_expires_at"`
	RefreshToken     string    `json:"refresh_token"`
	RefreshExpiresAt time.Time `json:"refresh_expires_at"`
	UserID           string    `json:"user_id"`
	User             *User     `json:"user,omitempty"`
}

type Service struct {
	users   Users
	store   Store
	signer  *auth.Signer
	limiter *limiter
	now     func() time.Time
}

func NewService(users Users, store Store, signer *auth.Signer) *Service {
	return &Service{users: users, store: store, signer: signer, limiter: newLimiter(maxFailedLogins, lockoutWindow), now: time.Now}
}

func (s *Service) Register(ctx context.Context, name, email, password string) (*Tokens, error) {
	name = strings.TrimSpace(name)
	email = strings.ToLower(strings.TrimSpace(email))
	if name == "" || utf8.RuneCountInString(name) > 100 {
		return nil, errors.Join(ErrInvalidInput, errors.New("name is required (at most 100 characters)"))
	}
	if a, err := mail.ParseAddress(email); err != nil || a.Address != email {
		return nil, errors.Join(ErrInvalidInput, errors.New("a valid email is required"))
	}
	if len(password) < minPassword || len(password) > maxPassword {
		return nil, errors.Join(ErrInvalidInput, errors.New("password must be 8 to 72 characters"))
	}
	u, err := s.users.Create(ctx, name, email, password)
	if err != nil {
		return nil, err
	}
	return s.newLogin(ctx, u)
}

func (s *Service) Login(ctx context.Context, email, password string) (*Tokens, error) {
	email = strings.ToLower(strings.TrimSpace(email))
	if email == "" || password == "" {
		return nil, ErrInvalidCredentials
	}
	if !s.limiter.allowed(email, s.now()) {
		return nil, ErrTooManyAttempts
	}
	u, err := s.users.VerifyCredentials(ctx, email, password)
	if errors.Is(err, ErrInvalidCredentials) {
		s.limiter.fail(email, s.now())
		return nil, err
	}
	if err != nil {
		return nil, err
	}
	s.limiter.reset(email)
	return s.newLogin(ctx, u)
}

func (s *Service) Refresh(ctx context.Context, refreshToken string) (*Tokens, error) {
	if refreshToken == "" {
		return nil, ErrInvalidRefreshToken
	}
	next := newRefreshToken()
	nextExp := s.now().Add(RefreshTTL)
	userID, err := s.store.Rotate(ctx, refreshToken, next, nextExp, RotationGrace)
	if err != nil {
		return nil, err
	}
	access, accessExp, err := s.signer.Issue(userID, AccessTTL)
	if err != nil {
		return nil, err
	}
	return &Tokens{AccessToken: access, AccessExpiresAt: accessExp, RefreshToken: next, RefreshExpiresAt: nextExp, UserID: userID}, nil
}

func (s *Service) Logout(ctx context.Context, refreshToken string) error {
	if refreshToken == "" {
		return nil
	}
	return s.store.RevokeFamily(ctx, refreshToken)
}

func (s *Service) newLogin(ctx context.Context, u *User) (*Tokens, error) {
	refresh := newRefreshToken()
	refreshExp := s.now().Add(RefreshTTL)
	if err := s.store.Create(ctx, u.ID, "", refresh, refreshExp); err != nil {
		return nil, err
	}
	access, accessExp, err := s.signer.Issue(u.ID, AccessTTL)
	if err != nil {
		return nil, err
	}
	return &Tokens{AccessToken: access, AccessExpiresAt: accessExp, RefreshToken: refresh, RefreshExpiresAt: refreshExp, UserID: u.ID, User: u}, nil
}

func newRefreshToken() string { return rand.Text() + rand.Text() }

type limiter struct {
	mu     sync.Mutex
	max    int
	window time.Duration
	fails  map[string][]time.Time
}

func newLimiter(max int, window time.Duration) *limiter {
	return &limiter{max: max, window: window, fails: map[string][]time.Time{}}
}

func (l *limiter) recent(key string, now time.Time) []time.Time {
	kept := l.fails[key][:0]
	for _, t := range l.fails[key] {
		if now.Sub(t) < l.window {
			kept = append(kept, t)
		}
	}
	if len(kept) == 0 {
		delete(l.fails, key)
		return nil
	}
	l.fails[key] = kept
	return kept
}

func (l *limiter) allowed(key string, now time.Time) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	return len(l.recent(key, now)) < l.max
}

func (l *limiter) fail(key string, now time.Time) {
	l.mu.Lock()
	defer l.mu.Unlock()
	if len(l.fails) > maxTrackedKeys {
		for k := range l.fails {
			l.recent(k, now)
		}
	}
	l.fails[key] = append(l.recent(key, now), now)
}

func (l *limiter) reset(key string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	delete(l.fails, key)
}
