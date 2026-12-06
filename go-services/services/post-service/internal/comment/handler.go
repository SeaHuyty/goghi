package comment

import (
	"context"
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
	mux.HandleFunc("POST /post/{id}/comments", h.Add)
	mux.HandleFunc("GET /post/{id}/comments", h.List)
	mux.HandleFunc("GET /comments/{id}/replies", h.ListReplies)
	mux.HandleFunc("DELETE /comments/{id}", h.Delete)
}

func (h *Handler) ListReplies(w http.ResponseWriter, r *http.Request) {
	page, ok := common.PageParam(w, r)
	if !ok {
		return
	}
	replies, err := h.svc.ListReplies(r.Context(), r.PathValue("id"), page)
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, replies)
}

func (h *Handler) Add(w http.ResponseWriter, r *http.Request) {
	var in Input
	if !common.Decode(w, r, &in) {
		return
	}
	in.UserID = auth.UserID(r.Context())
	c, err := h.svc.Add(r.Context(), r.PathValue("id"), in)
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	h.publish(r.Context(), c)
	jsonutil.WriteJSON(w, http.StatusCreated, c)
}

func (h *Handler) publish(ctx context.Context, c *Comment) {
	postOwner, parentOwner, err := h.svc.Recipients(ctx, c)
	if err != nil {
		slog.ErrorContext(ctx, "look up comment recipients", "comment_id", c.ID, "error", err)
		return
	}
	e := events.New(events.PostCommented, c.UserID, postOwner)
	if c.ParentID != nil && parentOwner != "" {
		e = events.New(events.CommentReplied, c.UserID, parentOwner)
	}
	e.PostID, e.CommentID = c.PostID, c.ID
	h.events.Publish(ctx, e)
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	page, ok := common.PageParam(w, r)
	if !ok {
		return
	}
	comments, err := h.svc.List(r.Context(), r.PathValue("id"), page)
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, comments)
}

func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) {
	if err := h.svc.Delete(r.Context(), r.PathValue("id"), auth.UserID(r.Context())); err != nil {
		common.WriteServiceError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
