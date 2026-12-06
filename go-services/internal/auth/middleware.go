package auth

import (
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"net/http"
	"os"
	"strings"
)

const InternalTokenHeader = "X-Internal-Token"

type userIDKey struct{}

func UserID(ctx context.Context) string {
	id, _ := ctx.Value(userIDKey{}).(string)
	return id
}

func WithUserID(ctx context.Context, userID string) context.Context {
	return context.WithValue(ctx, userIDKey{}, userID)
}

type PublicFunc func(r *http.Request) bool

func alwaysPublic(r *http.Request) bool {
	return r.URL.Path == "/health" || r.URL.Path == "/metrics" || strings.HasPrefix(r.URL.Path, "/internal/")
}

func ReadsArePublic(r *http.Request) bool {
	return r.Method == http.MethodGet || r.Method == http.MethodHead
}

func NothingIsPublic(*http.Request) bool { return false }

func (s *Signer) Middleware(public PublicFunc, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		token, hasToken := bearer(r)
		if !hasToken {
			if alwaysPublic(r) || public(r) {
				next.ServeHTTP(w, r)
				return
			}
			unauthorized(w, "missing access token")
			return
		}
		claims, err := s.Verify(token)
		if err != nil {
			msg := "invalid access token"
			if errors.Is(err, ErrExpiredToken) {
				msg = "access token expired"
			}
			unauthorized(w, msg)
			return
		}
		inner := r.WithContext(WithUserID(r.Context(), claims.Subject))
		next.ServeHTTP(w, inner)
		r.Pattern = inner.Pattern
	})
}

func bearer(r *http.Request) (string, bool) {
	h := r.Header.Get("Authorization")
	if h == "" {
		return "", false
	}
	scheme, token, ok := strings.Cut(h, " ")
	if !ok || !strings.EqualFold(scheme, "Bearer") {
		return "", true
	}
	return strings.TrimSpace(token), true
}

func InternalTokenFromEnv() (string, error) {
	t := os.Getenv("INTERNAL_API_TOKEN")
	if len(t) < 16 {
		return "", errors.New("INTERNAL_API_TOKEN must be set (at least 16 characters)")
	}
	return t, nil
}

func RequireInternal(token string, next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		got := r.Header.Get(InternalTokenHeader)
		if token == "" || subtle.ConstantTimeCompare([]byte(got), []byte(token)) != 1 {
			writeError(w, http.StatusForbidden, "forbidden")
			return
		}
		next(w, r)
	}
}

func unauthorized(w http.ResponseWriter, msg string) {
	w.Header().Set("WWW-Authenticate", `Bearer realm="goghi"`)
	writeError(w, http.StatusUnauthorized, msg)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(map[string]string{"error": msg})
}
