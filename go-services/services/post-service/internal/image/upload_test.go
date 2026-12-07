package image

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestServeFallsBackToSeedDir(t *testing.T) {
	dir, seedDir := t.TempDir(), t.TempDir()
	const uploaded, seeded = "AAAAAAAAAAAAAAAAAAAAAAAAAA.webp", "BBBBBBBBBBBBBBBBBBBBBBBBBB.webp"
	os.WriteFile(filepath.Join(dir, uploaded), []byte("upload"), 0o644)
	os.WriteFile(filepath.Join(seedDir, seeded), []byte("seed"), 0o644)

	u, err := NewUploader(dir, seedDir, "http://localhost:8081")
	if err != nil {
		t.Fatal(err)
	}
	mux := http.NewServeMux()
	RegisterUploadRoutes(mux, u)

	tests := []struct {
		name, file string
		code       int
		body       string
	}{
		{"uploaded file", uploaded, http.StatusOK, "upload"},
		{"seed file", seeded, http.StatusOK, "seed"},
		{"missing file", "CCCCCCCCCCCCCCCCCCCCCCCCCC.webp", http.StatusNotFound, ""},
		{"bad name", "..%2Fsecret.webp", http.StatusNotFound, ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			rec := httptest.NewRecorder()
			mux.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/uploads/"+tt.file, nil))
			if rec.Code != tt.code {
				t.Fatalf("code = %d, want %d", rec.Code, tt.code)
			}
			if tt.body != "" && rec.Body.String() != tt.body {
				t.Fatalf("body = %q, want %q", rec.Body.String(), tt.body)
			}
		})
	}
}
