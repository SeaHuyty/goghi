package image

import (
	"net/http"
	"strconv"

	"github.com/SeaHuyty/goghi/internal/auth"
	"github.com/SeaHuyty/goghi/services/post-service/internal/common"
	"github.com/SeaHuyty/goghi/services/post-service/internal/jsonutil"
)

type Handler struct {
	svc *Service
}

func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

func RegisterRoutes(mux *http.ServeMux, h *Handler) {
	mux.HandleFunc("POST /post/{id}/images", h.Add)
	mux.HandleFunc("DELETE /images/{id}", h.Delete)
	mux.HandleFunc("GET /images/random", h.Random)
}

// Random handles GET /images/random?limit=n: up to n images (default 30, at most 60) in random order.
func (h *Handler) Random(w http.ResponseWriter, r *http.Request) {
	limit := DefaultRandom
	if raw := r.URL.Query().Get("limit"); raw != "" {
		n, err := strconv.Atoi(raw)
		if err != nil || n < 1 || n > MaxRandom {
			jsonutil.WriteError(w, http.StatusBadRequest, "limit must be between 1 and 60")
			return
		}
		limit = n
	}
	images, err := h.svc.Random(r.Context(), limit)
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, images)
}

func (h *Handler) Add(w http.ResponseWriter, r *http.Request) {
	var in Input
	if !common.Decode(w, r, &in) {
		return
	}
	img, err := h.svc.Add(r.Context(), r.PathValue("id"), auth.UserID(r.Context()), in)
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusCreated, img)
}

func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) {
	if err := h.svc.Delete(r.Context(), r.PathValue("id"), auth.UserID(r.Context())); err != nil {
		common.WriteServiceError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
