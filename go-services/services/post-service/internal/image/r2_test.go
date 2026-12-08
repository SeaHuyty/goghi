package image

import (
	"bytes"
	"context"
	"encoding/json"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

type fakeStore struct {
	key, contentType string
	body             []byte
}

func (f *fakeStore) Put(_ context.Context, key, contentType string, body []byte) error {
	f.key, f.contentType, f.body = key, contentType, body
	return nil
}

var pngBytes = append([]byte("\x89PNG\r\n\x1a\n"), make([]byte, 32)...)

func TestRemoteUploaderStoresInBucketAndReturnsPublicURL(t *testing.T) {
	store := &fakeStore{}
	mux := http.NewServeMux()
	RegisterUploadRoutes(mux, NewRemoteUploader(store, "https://img.example.com/"))

	var buf bytes.Buffer
	mw := multipart.NewWriter(&buf)
	fw, _ := mw.CreateFormFile("file", "photo.png")
	fw.Write(pngBytes)
	mw.Close()

	rec := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodPost, "/uploads", &buf)
	req.Header.Set("Content-Type", mw.FormDataContentType())
	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusCreated {
		t.Fatalf("code = %d, body %s", rec.Code, rec.Body)
	}
	var got struct{ URL string }
	json.NewDecoder(rec.Body).Decode(&got)
	name := strings.TrimPrefix(store.key, "uploads/")
	if !filenameRe.MatchString(name) {
		t.Fatalf("stored key %q has no valid file name", store.key)
	}
	if want := "https://img.example.com/uploads/" + name; got.URL != want {
		t.Fatalf("url = %q, want %q", got.URL, want)
	}
	if store.contentType != "image/png" || !bytes.Equal(store.body, pngBytes) {
		t.Fatalf("stored %q / %d bytes", store.contentType, len(store.body))
	}
}

func TestRemoteUploaderRedirectsOldLinks(t *testing.T) {
	mux := http.NewServeMux()
	RegisterUploadRoutes(mux, NewRemoteUploader(&fakeStore{}, "https://img.example.com"))

	const name = "AAAAAAAAAAAAAAAAAAAAAAAAAA.webp"
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/uploads/"+name, nil))
	if rec.Code != http.StatusMovedPermanently || rec.Header().Get("Location") != "https://img.example.com/uploads/"+name {
		t.Fatalf("code %d, location %q", rec.Code, rec.Header().Get("Location"))
	}

	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/uploads/..%2Fsecret.webp", nil))
	if rec.Code != http.StatusNotFound {
		t.Fatalf("bad name: code %d", rec.Code)
	}
}

func TestR2ConfigFromEnv(t *testing.T) {
	full := map[string]string{
		"R2_ACCOUNT_ID": "acc", "R2_ACCESS_KEY_ID": "id", "R2_SECRET_ACCESS_KEY": "secret",
		"R2_BUCKET": "goghi", "R2_PUBLIC_URL": "https://img.example.com/",
	}
	env := func(m map[string]string) func(string) string { return func(k string) string { return m[k] } }

	if _, ok, err := R2ConfigFromEnv(env(nil)); ok || err != nil {
		t.Fatalf("none set: ok=%v err=%v, want local disk", ok, err)
	}
	cfg, ok, err := R2ConfigFromEnv(env(full))
	if !ok || err != nil || cfg.PublicURL != "https://img.example.com" || cfg.Bucket != "goghi" {
		t.Fatalf("full: %+v ok=%v err=%v", cfg, ok, err)
	}
	partial := map[string]string{"R2_BUCKET": "goghi"}
	if _, _, err := R2ConfigFromEnv(env(partial)); err == nil || !strings.Contains(err.Error(), "R2_ACCOUNT_ID") {
		t.Fatalf("partial: err=%v", err)
	}
	insecure := map[string]string{}
	for k, v := range full {
		insecure[k] = v
	}
	insecure["R2_PUBLIC_URL"] = "http://img.example.com"
	if _, _, err := R2ConfigFromEnv(env(insecure)); err == nil {
		t.Fatal("http public URL accepted")
	}
}
