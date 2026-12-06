package auth

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

var secret = []byte("0123456789abcdef0123456789abcdef")

func newSigner(t *testing.T) *Signer {
	t.Helper()
	s, err := NewSigner(secret)
	if err != nil {
		t.Fatal(err)
	}
	return s
}

func TestIssueAndVerify(t *testing.T) {
	s := newSigner(t)
	tok, exp, err := s.Issue("user-1", time.Minute)
	if err != nil {
		t.Fatal(err)
	}
	if time.Until(exp) <= 0 {
		t.Fatalf("expiry %v is not in the future", exp)
	}
	c, err := s.Verify(tok)
	if err != nil {
		t.Fatalf("Verify: %v", err)
	}
	if c.Subject != "user-1" || c.Issuer != Issuer {
		t.Fatalf("claims = %+v", c)
	}
}

func TestShortSecretRejected(t *testing.T) {
	if _, err := NewSigner([]byte("short")); err == nil {
		t.Fatal("expected an error for a short secret")
	}
}

func TestVerifyRejects(t *testing.T) {
	s := newSigner(t)
	good, _, _ := s.Issue("user-1", time.Minute)
	other, _ := NewSigner([]byte("ffffffffffffffffffffffffffffffff"))
	foreign, _, _ := other.Issue("user-1", time.Minute)

	parts := strings.Split(good, ".")
	tamperedPayload := parts[0] + "." + strings.Repeat("A", len(parts[1])) + "." + parts[2]
	noneAlg := "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0." + parts[1] + "."

	expired := newSigner(t)
	expired.now = func() time.Time { return time.Now().Add(-time.Hour) }
	old, _, _ := expired.Issue("user-1", time.Minute)

	cases := map[string]struct {
		token string
		want  error
	}{
		"garbage":          {"abc", ErrInvalidToken},
		"empty":            {"", ErrInvalidToken},
		"other secret":     {foreign, ErrInvalidToken},
		"tampered payload": {tamperedPayload, ErrInvalidToken},
		"alg none":         {noneAlg, ErrInvalidToken},
		"expired":          {old, ErrExpiredToken},
	}
	for name, tc := range cases {
		if _, err := s.Verify(tc.token); err != tc.want {
			t.Errorf("%s: err = %v, want %v", name, err, tc.want)
		}
	}
}

func TestMiddleware(t *testing.T) {
	s := newSigner(t)
	tok, _, _ := s.Issue("user-1", time.Minute)

	var seen string
	h := s.Middleware(ReadsArePublic, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		seen = UserID(r.Context())
	}))

	cases := []struct {
		name, method, path, auth string
		status                   int
		user                     string
	}{
		{"public read, no token", "GET", "/posts", "", 200, ""},
		{"public read, token", "GET", "/posts", "Bearer " + tok, 200, "user-1"},
		{"write without token", "POST", "/post", "", 401, ""},
		{"write with token", "POST", "/post", "Bearer " + tok, 200, "user-1"},
		{"bad token on a read", "GET", "/posts", "Bearer nope", 401, ""},
		{"wrong scheme", "POST", "/post", "Basic abc", 401, ""},
		{"health", "POST", "/health", "", 200, ""},
		{"internal", "POST", "/internal/x", "", 200, ""},
	}
	for _, tc := range cases {
		seen = ""
		req := httptest.NewRequest(tc.method, tc.path, nil)
		if tc.auth != "" {
			req.Header.Set("Authorization", tc.auth)
		}
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		if rec.Code != tc.status || seen != tc.user {
			t.Errorf("%s: status %d user %q, want %d %q", tc.name, rec.Code, seen, tc.status, tc.user)
		}
	}
}

func TestMiddlewareKeepsRoutePattern(t *testing.T) {
	s := newSigner(t)
	tok, _, _ := s.Issue("user-1", time.Minute)
	mux := http.NewServeMux()
	mux.HandleFunc("POST /post/{id}", func(http.ResponseWriter, *http.Request) {})

	req := httptest.NewRequest("POST", "/post/42", nil)
	req.Header.Set("Authorization", "Bearer "+tok)
	s.Middleware(NothingIsPublic, mux).ServeHTTP(httptest.NewRecorder(), req)
	if req.Pattern != "POST /post/{id}" {
		t.Fatalf("Pattern = %q, want the matched route", req.Pattern)
	}
}

func TestRequireInternal(t *testing.T) {
	h := RequireInternal("internal-secret-123", func(w http.ResponseWriter, r *http.Request) {})
	for _, tc := range []struct {
		header string
		status int
	}{{"", 403}, {"wrong", 403}, {"internal-secret-123", 200}} {
		req := httptest.NewRequest("POST", "/internal/x", nil)
		req.Header.Set(InternalTokenHeader, tc.header)
		rec := httptest.NewRecorder()
		h(rec, req)
		if rec.Code != tc.status {
			t.Errorf("header %q: status %d, want %d", tc.header, rec.Code, tc.status)
		}
	}
	h = RequireInternal("", func(w http.ResponseWriter, r *http.Request) {})
	rec := httptest.NewRecorder()
	h(rec, httptest.NewRequest("POST", "/internal/x", nil))
	if rec.Code != 403 {
		t.Errorf("empty configured token: status %d, want 403", rec.Code)
	}
}
