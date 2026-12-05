// Package observability gives every goghi service the same JSON request logs
// (log/slog) and Prometheus metrics, so the three services can be watched the
// same way locally (Prometheus + Grafana in Compose) and in the cloud (/metrics).
package observability

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"io"
	"log/slog"
	"net/http"
	"os"
	"runtime/debug"
	"strconv"
	"strings"
	"time"

	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/collectors"
	"github.com/prometheus/client_golang/prometheus/promhttp"
)

// RequestIDHeader carries the request ID between the frontend, the services and the logs.
const RequestIDHeader = "X-Request-ID"

// Observer holds one service's logger and metrics.
type Observer struct {
	Service string
	Logger  *slog.Logger

	registry *prometheus.Registry
	requests *prometheus.CounterVec
	duration *prometheus.HistogramVec
	inFlight prometheus.Gauge
}

// New creates the observer for a service. Logs are JSON on stdout; set
// LOG_LEVEL=debug|info|warn|error to change the level (default info).
func New(service string) *Observer {
	return newObserver(service, os.Stdout)
}

func newObserver(service string, logOutput io.Writer) *Observer {
	logger := slog.New(slog.NewJSONHandler(logOutput, &slog.HandlerOptions{
		Level: parseLevel(os.Getenv("LOG_LEVEL")),
	})).With("service", service)

	labels := prometheus.Labels{"service": service}
	o := &Observer{
		Service:  service,
		Logger:   logger,
		registry: prometheus.NewRegistry(),
		requests: prometheus.NewCounterVec(prometheus.CounterOpts{
			Name:        "http_requests_total",
			Help:        "HTTP requests handled, by method, route pattern and status code.",
			ConstLabels: labels,
		}, []string{"method", "route", "status"}),
		duration: prometheus.NewHistogramVec(prometheus.HistogramOpts{
			Name:        "http_request_duration_seconds",
			Help:        "Time to handle an HTTP request, by method and route pattern.",
			ConstLabels: labels,
			Buckets:     []float64{0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5},
		}, []string{"method", "route"}),
		inFlight: prometheus.NewGauge(prometheus.GaugeOpts{
			Name:        "http_requests_in_flight",
			Help:        "HTTP requests being handled right now.",
			ConstLabels: labels,
		}),
	}
	o.registry.MustRegister(
		o.requests, o.duration, o.inFlight,
		collectors.NewGoCollector(),
		collectors.NewProcessCollector(collectors.ProcessCollectorOpts{}),
	)
	return o
}

// MetricsHandler serves the Prometheus metrics. Mount it at GET /metrics.
func (o *Observer) MetricsHandler() http.Handler {
	return promhttp.HandlerFor(o.registry, promhttp.HandlerOpts{Registry: o.registry})
}

// Middleware wraps the service's router. For every request it:
//   - reuses the caller's X-Request-ID or creates one, and returns it in the response;
//   - records http_requests_total, http_request_duration_seconds and in-flight requests;
//   - writes one JSON log line (except for /health and /metrics, which would only be noise);
//   - turns a panic into a 500 response and an error log with the stack trace.
//
// The route label is the ServeMux pattern (e.g. "GET /users/{id}"), not the raw
// path, so user IDs never become separate metric series.
func (o *Observer) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		id := requestID(r.Header.Get(RequestIDHeader))
		w.Header().Set(RequestIDHeader, id)
		r = r.WithContext(context.WithValue(r.Context(), requestIDKey{}, id))

		rec := &recorder{ResponseWriter: w, status: http.StatusOK}
		o.inFlight.Inc()
		defer func() {
			o.inFlight.Dec()
			if p := recover(); p != nil {
				if p == http.ErrAbortHandler { // client went away; let net/http handle it
					panic(p)
				}
				o.Logger.Error("panic while handling request",
					"request_id", id, "panic", p, "stack", string(debug.Stack()))
				if !rec.wroteHeader {
					http.Error(rec, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
				} else {
					rec.status = http.StatusInternalServerError
				}
			}
			o.observe(r, rec, id, time.Since(start))
		}()

		next.ServeHTTP(rec, r)
	})
}

func (o *Observer) observe(r *http.Request, rec *recorder, id string, elapsed time.Duration) {
	route := r.Pattern // set by ServeMux while routing; empty when no route matched
	if route == "" {
		route = "unmatched"
	}
	if r.URL.Path == "/metrics" {
		return
	}
	o.requests.WithLabelValues(r.Method, route, strconv.Itoa(rec.status)).Inc()
	o.duration.WithLabelValues(r.Method, route).Observe(elapsed.Seconds())

	if r.URL.Path == "/health" {
		return
	}
	level := slog.LevelInfo
	switch {
	case rec.status >= 500:
		level = slog.LevelError
	case rec.status >= 400:
		level = slog.LevelWarn
	}
	o.Logger.LogAttrs(r.Context(), level, "request",
		slog.String("request_id", id),
		slog.String("method", r.Method),
		slog.String("path", r.URL.Path),
		slog.String("route", route),
		slog.Int("status", rec.status),
		slog.Int64("bytes", rec.bytes),
		slog.Float64("duration_ms", float64(elapsed.Microseconds())/1000),
		slog.String("remote_ip", clientIP(r)),
		slog.String("user_agent", r.UserAgent()),
	)
}

type requestIDKey struct{}

// RequestID returns the request ID the middleware stored in the context, or "".
func RequestID(ctx context.Context) string {
	id, _ := ctx.Value(requestIDKey{}).(string)
	return id
}

// requestID keeps a caller's ID if it is short and plain, otherwise makes a new one.
func requestID(incoming string) string {
	if n := len(incoming); n > 0 && n <= 64 && strings.IndexFunc(incoming, func(c rune) bool {
		return !(c == '-' || c == '_' || c == '.' || ('0' <= c && c <= '9') || ('a' <= c && c <= 'z') || ('A' <= c && c <= 'Z'))
	}) < 0 {
		return incoming
	}
	b := make([]byte, 8)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

// clientIP prefers the first X-Forwarded-For hop, which the hosting platforms' proxies set.
func clientIP(r *http.Request) string {
	if fwd := r.Header.Get("X-Forwarded-For"); fwd != "" {
		first, _, _ := strings.Cut(fwd, ",")
		return strings.TrimSpace(first)
	}
	host := r.RemoteAddr
	if i := strings.LastIndexByte(host, ':'); i >= 0 {
		host = host[:i]
	}
	return strings.Trim(host, "[]")
}

func parseLevel(s string) slog.Level {
	var level slog.Level
	if err := level.UnmarshalText([]byte(s)); err != nil {
		return slog.LevelInfo
	}
	return level
}

// recorder remembers the status code and body size the handler wrote.
type recorder struct {
	http.ResponseWriter
	status      int
	bytes       int64
	wroteHeader bool
}

func (r *recorder) WriteHeader(code int) {
	if !r.wroteHeader {
		r.status = code
		r.wroteHeader = true
	}
	r.ResponseWriter.WriteHeader(code)
}

func (r *recorder) Write(b []byte) (int, error) {
	r.wroteHeader = true
	n, err := r.ResponseWriter.Write(b)
	r.bytes += int64(n)
	return n, err
}

// Unwrap lets http.ResponseController reach the real writer (Flush, deadlines).
func (r *recorder) Unwrap() http.ResponseWriter { return r.ResponseWriter }
