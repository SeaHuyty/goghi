package message

import (
	"net/http"

	"github.com/SeaHuyty/goghi/services/message-service/internal/common"
	"github.com/SeaHuyty/goghi/services/message-service/internal/jsonutil"
)

type Handler struct {
	svc *Service
}

func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

func RegisterRoutes(mux *http.ServeMux, h *Handler) {
	mux.HandleFunc("POST /conversations/{id}/messages", h.Send)
	mux.HandleFunc("GET /conversations/{id}/messages", h.List)
	mux.HandleFunc("POST /conversations/{id}/read", h.MarkRead)
}

func (h *Handler) Send(w http.ResponseWriter, r *http.Request) {
	var in SendInput
	if !common.Decode(w, r, &in) {
		return
	}
	m, err := h.svc.Send(r.Context(), r.PathValue("id"), in)
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusCreated, m)
}

// GET /conversations/{id}/messages?user_id=...[&after=<message id>]
func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	list, err := h.svc.List(r.Context(), r.PathValue("id"), q.Get("user_id"), q.Get("after"))
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, list)
}

func (h *Handler) MarkRead(w http.ResponseWriter, r *http.Request) {
	var in ReadInput
	if !common.Decode(w, r, &in) {
		return
	}
	if err := h.svc.MarkRead(r.Context(), r.PathValue("id"), in); err != nil {
		common.WriteServiceError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
