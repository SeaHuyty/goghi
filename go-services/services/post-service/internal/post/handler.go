package post

import (
	"net/http"

	"github.com/SeaHuyty/goghi/internal/auth"
	"github.com/SeaHuyty/goghi/internal/events"
	"github.com/SeaHuyty/goghi/services/post-service/internal/common"
	"github.com/SeaHuyty/goghi/services/post-service/internal/image"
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
	mux.HandleFunc("POST /post", h.Create)
	mux.HandleFunc("GET /post/{id}", h.Get)
	mux.HandleFunc("DELETE /post/{id}", h.Delete)
	mux.HandleFunc("GET /posts", h.List)
	mux.HandleFunc("GET /posts/{id}", h.ListByUser) // posts by user id
	mux.HandleFunc("DELETE /post/{id}/repost", h.UndoRepost)
}

func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	var in Input
	if !common.Decode(w, r, &in) {
		return
	}
	in.UserID = auth.UserID(r.Context())
	p, err := h.svc.Create(r.Context(), in)
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	// Tell the original author that their post was reposted or quoted (not when it is their own).
	if p.Original != nil && p.Original.UserID != p.UserID {
		e := events.New(events.PostReposted, p.UserID, p.Original.UserID)
		e.PostID = p.Original.ID
		h.events.Publish(r.Context(), e)
	}
	if len(p.Images) > 0 {
		h.events.Publish(r.Context(), image.AddedEvent(p.UserID, p.Images))
	}
	jsonutil.WriteJSON(w, http.StatusCreated, p)
}

func (h *Handler) Get(w http.ResponseWriter, r *http.Request) {
	p, err := h.svc.Get(r.Context(), r.PathValue("id"), auth.UserID(r.Context()))
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, p)
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	if r.URL.Query().Has("ids") {
		h.ListByIDs(w, r)
		return
	}
	page, ok := common.PageParam(w, r)
	if !ok {
		return
	}
	posts, err := h.svc.List(r.Context(), auth.UserID(r.Context()), page)
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, posts)
}

// ListByIDs handles GET /posts?ids=a,b,c: the posts in the order given, skipping ids that no longer exist.
func (h *Handler) ListByIDs(w http.ResponseWriter, r *http.Request) {
	ids, err := ParseIDs(r.URL.Query().Get("ids"))
	if err != nil {
		jsonutil.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}
	posts, err := h.svc.ListByIDs(r.Context(), ids, auth.UserID(r.Context()))
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, posts)
}

func (h *Handler) ListByUser(w http.ResponseWriter, r *http.Request) {
	page, ok := common.PageParam(w, r)
	if !ok {
		return
	}
	posts, err := h.svc.ListByUser(r.Context(), r.PathValue("id"), auth.UserID(r.Context()), page)
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, posts)
}

func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) {
	if err := h.svc.Delete(r.Context(), r.PathValue("id"), auth.UserID(r.Context())); err != nil {
		common.WriteServiceError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// UndoRepost handles DELETE /post/{id}/repost with body {user_id}.
func (h *Handler) UndoRepost(w http.ResponseWriter, r *http.Request) {
	// The user comes from the access token, never from the request body.
	in := UndoRepostInput{UserID: auth.UserID(r.Context())}
	if err := h.svc.UndoRepost(r.Context(), r.PathValue("id"), in); err != nil {
		common.WriteServiceError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
