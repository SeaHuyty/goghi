package observability

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func newTestServer(t *testing.T) (*Observer, *bytes.Buffer, http.Handler) {
	t.Helper()
	var logs bytes.Buffer
	o := newObserver("test-service", &logs)

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("ok")) })
	mux.HandleFunc("GET /users/{id}", func(w http.ResponseWriter, r *http.Request) {
		if r.PathValue("id") == "missing" {
			http.Error(w, "not found", http.StatusNotFound)
			return
		}
		w.Write([]byte(`{"id":"` + r.PathValue("id") + `"}`))
	})
	mux.HandleFunc("GET /boom", func(w http.ResponseWriter, r *http.Request) { panic("kaboom") })
	mux.Handle("GET /metrics", o.MetricsHandler())
	return o, &logs, o.Middleware(mux)
}

func do(h http.Handler, method, path string, header http.Header) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, path, nil)
	for k, vs := range header {
		for _, v := range vs {
			req.Header.Add(k, v)
		}
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func logLines(t *testing.T, buf *bytes.Buffer) []map[string]any {
	t.Helper()
	var out []map[string]any
	for _, line := range strings.Split(strings.TrimSpace(buf.String()), "\n") {
		if line == "" {
			continue
		}
		var m map[string]any
		if err := json.Unmarshal([]byte(line), &m); err != nil {
			t.Fatalf("log line is not JSON: %q: %v", line, err)
		}
		out = append(out, m)
	}
	return out
}

func TestRequestIsLoggedAsJSON(t *testing.T) {
	_, logs, h := newTestServer(t)
	rec := do(h, "GET", "/users/42", http.Header{RequestIDHeader: {"abc-123"}})

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	if got := rec.Header().Get(RequestIDHeader); got != "abc-123" {
		t.Errorf("response request ID = %q, want the caller's abc-123", got)
	}
	lines := logLines(t, logs)
	if len(lines) != 1 {
		t.Fatalf("got %d log lines, want 1: %v", len(lines), lines)
	}
	l := lines[0]
	want := map[string]any{
		"level": "INFO", "msg": "request", "service": "test-service", "request_id": "abc-123",
		"method": "GET", "path": "/users/42", "route": "GET /users/{id}", "status": float64(200),
	}
	for k, v := range want {
		if l[k] != v {
			t.Errorf("log[%q] = %v, want %v", k, l[k], v)
		}
	}
	if _, ok := l["duration_ms"].(float64); !ok {
		t.Errorf("log has no numeric duration_ms: %v", l)
	}
}

func TestBadRequestIDIsReplaced(t *testing.T) {
	_, _, h := newTestServer(t)
	rec := do(h, "GET", "/users/1", http.Header{RequestIDHeader: {"bad id\nwith newline"}})
	got := rec.Header().Get(RequestIDHeader)
	if got == "" || strings.ContainsAny(got, " \n") {
		t.Errorf("request ID = %q, want a newly generated one", got)
	}
}

func TestLogLevelFollowsStatus(t *testing.T) {
	_, logs, h := newTestServer(t)
	do(h, "GET", "/users/missing", nil)
	do(h, "GET", "/nope", nil)
	lines := logLines(t, logs)
	if len(lines) != 2 {
		t.Fatalf("got %d log lines, want 2", len(lines))
	}
	if lines[0]["level"] != "WARN" || lines[0]["status"] != float64(404) {
		t.Errorf("404 log = %v, want level WARN", lines[0])
	}
	if lines[1]["route"] != "unmatched" {
		t.Errorf("unknown path route = %v, want unmatched", lines[1]["route"])
	}
}

func TestHealthAndMetricsAreNotLogged(t *testing.T) {
	_, logs, h := newTestServer(t)
	do(h, "GET", "/health", nil)
	do(h, "GET", "/metrics", nil)
	if logs.Len() != 0 {
		t.Errorf("expected no logs, got %s", logs.String())
	}
}

func TestPanicBecomes500(t *testing.T) {
	_, logs, h := newTestServer(t)
	rec := do(h, "GET", "/boom", nil)
	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, want 500", rec.Code)
	}
	lines := logLines(t, logs)
	if len(lines) != 2 || lines[0]["msg"] != "panic while handling request" || lines[1]["level"] != "ERROR" {
		t.Errorf("unexpected logs: %v", lines)
	}
}

func TestMetricsUseRoutePatterns(t *testing.T) {
	_, _, h := newTestServer(t)
	do(h, "GET", "/users/1", nil)
	do(h, "GET", "/users/2", nil)
	do(h, "GET", "/users/missing", nil)
	do(h, "GET", "/boom", nil)

	body := do(h, "GET", "/metrics", nil).Body.String()
	for _, want := range []string{
		`http_requests_total{method="GET",route="GET /users/{id}",service="test-service",status="200"} 2`,
		`http_requests_total{method="GET",route="GET /users/{id}",service="test-service",status="404"} 1`,
		`http_requests_total{method="GET",route="GET /boom",service="test-service",status="500"} 1`,
		`http_request_duration_seconds_count{method="GET",route="GET /users/{id}",service="test-service"} 3`,
		`http_requests_in_flight{service="test-service"} 1`, // the /metrics request itself
		`go_goroutines`,
	} {
		if !strings.Contains(body, want) {
			t.Errorf("/metrics is missing %q", want)
		}
	}
	if strings.Contains(body, `route="/users/1"`) || strings.Contains(body, `route="GET /metrics"`) {
		t.Errorf("/metrics has raw paths or counts itself:\n%s", body)
	}
}
