package user

import (
	"encoding/json"
	"errors"
	"net/http"

	"github.com/SeaHuyty/goghi/internal/auth"
	"github.com/SeaHuyty/goghi/services/user-service/internal/jsonutil"
)

type Handler struct {
	svc           *Service
	internalToken string
}

func NewHandler(svc *Service, internalToken string) *Handler {
	return &Handler{svc: svc, internalToken: internalToken}
}

func RegisterRoutes(mux *http.ServeMux, h *Handler) {
	mux.HandleFunc("POST /users", h.Create)
	mux.HandleFunc("GET /users/search", h.Search)
	mux.HandleFunc("GET /users/{id}", h.Get)
	mux.HandleFunc("PUT /users/{id}", h.Update)
	mux.HandleFunc("DELETE /users/{id}", h.Delete)
	mux.HandleFunc("POST /internal/verify-credentials", auth.RequireInternal(h.internalToken, h.VerifyCredentials))
}

func (h *Handler) VerifyCredentials(w http.ResponseWriter, r *http.Request) {
	var in CredentialsInput
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&in); err != nil {
		jsonutil.WriteError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}
	u, err := h.svc.VerifyCredentials(r.Context(), in.Email, in.Password)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, u)
}

func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	var in UserInput
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&in); err != nil {
		jsonutil.WriteError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}

	u, err := h.svc.Create(r.Context(), in)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusCreated, u)
}

func (h *Handler) Search(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query().Get("q")
	if len(q) > 200 {
		jsonutil.WriteError(w, http.StatusBadRequest, "query too long")
		return
	}
	users, err := h.svc.Search(r.Context(), q)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, map[string]any{"results": users})
}

func (h *Handler) Get(w http.ResponseWriter, r *http.Request) {
	id := r.URL.Path[len("/users/"):]
	u, err := h.svc.Get(r.Context(), id)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, u)
}

func (h *Handler) Update(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if id != auth.UserID(r.Context()) {
		writeServiceError(w, ErrForbidden)
		return
	}
	var in UserInput
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&in); err != nil {
		jsonutil.WriteError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}

	u, err := h.svc.Update(r.Context(), id, in)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, u)
}

func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if id != auth.UserID(r.Context()) {
		writeServiceError(w, ErrForbidden)
		return
	}
	err := h.svc.Delete(r.Context(), id)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func writeServiceError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, ErrInvalidInput):
		jsonutil.WriteError(w, http.StatusBadRequest, err.Error())
	case errors.Is(err, ErrEmailTaken):
		jsonutil.WriteError(w, http.StatusConflict, err.Error())
	case errors.Is(err, ErrInvalidCredentials):
		jsonutil.WriteError(w, http.StatusUnauthorized, err.Error())
	case errors.Is(err, ErrForbidden):
		jsonutil.WriteError(w, http.StatusForbidden, err.Error())
	case errors.Is(err, ErrNotFound):
		jsonutil.WriteError(w, http.StatusNotFound, err.Error())
	default:
		jsonutil.WriteError(w, http.StatusInternalServerError, "internal server error")
	}
}
