package like

import (
	"errors"
	"log/slog"
	"net/http"

	"github.com/SeaHuyty/goghi/internal/auth"
	"github.com/SeaHuyty/goghi/internal/events"
	"github.com/SeaHuyty/goghi/services/post-service/internal/common"
	"github.com/SeaHuyty/goghi/services/post-service/internal/jsonutil"
)

type Handler struct {
	svc    *Service
	events events.Publisher
}

func NewHandler(svc *Service, pub events.Publisher) *Handler {
	return &Handler{svc: svc, events: pub}
}

func RegisterRoutes(mux *http.ServeMux, h *Handler) {
	mux.HandleFunc("POST /post/{id}/likes", h.Like)
	mux.HandleFunc("DELETE /post/{id}/likes", h.Unlike)
	mux.HandleFunc("GET /post/{id}/likes", h.List)
}

func writeError(w http.ResponseWriter, err error) {
	if errors.Is(err, ErrAlreadyLiked) {
		jsonutil.WriteError(w, http.StatusConflict, err.Error())
		return
	}
	common.WriteServiceError(w, err)
}

func (h *Handler) Like(w http.ResponseWriter, r *http.Request) {
	in := Input{UserID: auth.UserID(r.Context())}
	l, err := h.svc.Like(r.Context(), r.PathValue("id"), in)
	if err != nil {
		writeError(w, err)
		return
	}
	if owner, err := h.svc.PostOwner(r.Context(), l.PostID); err != nil {
		slog.ErrorContext(r.Context(), "look up post owner", "post_id", l.PostID, "error", err)
	} else {
		e := events.New(events.PostLiked, l.UserID, owner)
		e.PostID = l.PostID
		h.events.Publish(r.Context(), e)
	}
	jsonutil.WriteJSON(w, http.StatusCreated, l)
}

func (h *Handler) Unlike(w http.ResponseWriter, r *http.Request) {
	in := Input{UserID: auth.UserID(r.Context())}
	if err := h.svc.Unlike(r.Context(), r.PathValue("id"), in); err != nil {
		writeError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	likes, err := h.svc.List(r.Context(), r.PathValue("id"))
	if err != nil {
		writeError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, likes)
}
