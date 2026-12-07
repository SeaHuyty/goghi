package image

import (
	"crypto/rand"
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"

	"github.com/SeaHuyty/goghi/services/post-service/internal/jsonutil"
)

const MaxUploadSize = 5 << 20

var extensions = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/gif":  ".gif",
	"image/webp": ".webp",
}

var filenameRe = regexp.MustCompile(`^[A-Z2-7]{26}\.(jpg|png|gif|webp)$`)

type Uploader struct {
	dir     string
	seedDir string
	baseURL string
}

func NewUploader(dir, seedDir, baseURL string) (*Uploader, error) {
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return nil, err
	}
	return &Uploader{dir: dir, seedDir: seedDir, baseURL: strings.TrimRight(baseURL, "/")}, nil
}

func RegisterUploadRoutes(mux *http.ServeMux, u *Uploader) {
	mux.HandleFunc("POST /uploads", u.Upload)
	mux.HandleFunc("GET /uploads/{filename}", u.Serve)
}

func (u *Uploader) Upload(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, MaxUploadSize+1<<20)

	file, header, err := r.FormFile("file")
	if err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			jsonutil.WriteError(w, http.StatusRequestEntityTooLarge, "file too large")
			return
		}
		jsonutil.WriteError(w, http.StatusBadRequest, "missing file")
		return
	}
	defer file.Close()
	defer r.MultipartForm.RemoveAll()

	if header.Size > MaxUploadSize {
		jsonutil.WriteError(w, http.StatusRequestEntityTooLarge, "file too large")
		return
	}

	data, err := io.ReadAll(file)
	if err != nil {
		jsonutil.WriteError(w, http.StatusInternalServerError, "internal server error")
		return
	}

	ext, ok := extensions[http.DetectContentType(data)]
	if !ok {
		jsonutil.WriteError(w, http.StatusUnsupportedMediaType, "only JPEG, PNG, GIF and WebP images are allowed")
		return
	}

	name := rand.Text() + ext
	if err := os.WriteFile(filepath.Join(u.dir, name), data, 0o644); err != nil {
		jsonutil.WriteError(w, http.StatusInternalServerError, "internal server error")
		return
	}
	jsonutil.WriteJSON(w, http.StatusCreated, map[string]string{"url": u.baseURL + "/uploads/" + name})
}

func (u *Uploader) Serve(w http.ResponseWriter, r *http.Request) {
	name := r.PathValue("filename")
	if !filenameRe.MatchString(name) {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("X-Content-Type-Options", "nosniff")
	path := filepath.Join(u.dir, name)
	if _, err := os.Stat(path); err != nil && u.seedDir != "" {
		path = filepath.Join(u.seedDir, name)
	}
	http.ServeFile(w, r, path)
}
