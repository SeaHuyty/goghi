package conversation

import (
	"net/http"

	"github.com/SeaHuyty/goghi/internal/auth"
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
	mux.HandleFunc("POST /conversations", h.Open)
	mux.HandleFunc("GET /conversations/{id}", h.Get)
	mux.HandleFunc("GET /users/{id}/conversations", h.ListForUser)
}

func (h *Handler) Open(w http.ResponseWriter, r *http.Request) {
	var in OpenInput
	if !common.Decode(w, r, &in) {
		return
	}
	in.UserID = auth.UserID(r.Context())
	c, created, err := h.svc.Open(r.Context(), in)
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	status := http.StatusOK
	if created {
		status = http.StatusCreated
	}
	jsonutil.WriteJSON(w, status, c)
}

func (h *Handler) Get(w http.ResponseWriter, r *http.Request) {
	c, err := h.svc.Get(r.Context(), r.PathValue("id"), auth.UserID(r.Context()))
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, c)
}

func (h *Handler) ListForUser(w http.ResponseWriter, r *http.Request) {
	if r.PathValue("id") != auth.UserID(r.Context()) {
		common.WriteServiceError(w, common.ErrForbidden)
		return
	}
	page, ok := common.PageParam(w, r)
	if !ok {
		return
	}
	list, err := h.svc.ListForUser(r.Context(), r.PathValue("id"), page)
	if err != nil {
		common.WriteServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, list)
}
