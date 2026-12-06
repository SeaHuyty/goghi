package follow

import (
	"encoding/json"
	"errors"
	"net/http"

	"github.com/SeaHuyty/goghi/internal/auth"
	"github.com/SeaHuyty/goghi/internal/events"
	"github.com/SeaHuyty/goghi/services/user-service/internal/jsonutil"
)

type Handler struct {
	svc    *Service
	events events.Publisher
}

func NewHandler(svc *Service, pub events.Publisher) *Handler {
	return &Handler{svc: svc, events: pub}
}

func RegisterRoutes(mux *http.ServeMux, h *Handler) {
	mux.HandleFunc("POST /follow", h.Follow)
	mux.HandleFunc("GET /followers/{id}", h.GetFollowers)
	mux.HandleFunc("GET /following/{id}", h.GetFollowing)
	mux.HandleFunc("POST /unfollow", h.Unfollow)
}

func (h *Handler) Follow(w http.ResponseWriter, r *http.Request) {
	var in FollowInput
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&in); err != nil {
		jsonutil.WriteError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}
	in.FollowerID = auth.UserID(r.Context())
	f, err := h.svc.Follow(r.Context(), in)
	if err != nil {
		switch {
		case errors.Is(err, ErrInvalidInput):
			jsonutil.WriteError(w, http.StatusBadRequest, err.Error())
		case errors.Is(err, ErrAlreadyFollowing):
			jsonutil.WriteError(w, http.StatusConflict, err.Error())
		case errors.Is(err, ErrNotFound):
			jsonutil.WriteError(w, http.StatusNotFound, "user not found")
		default:
			jsonutil.WriteError(w, http.StatusInternalServerError, "internal server error")
		}
		return
	}
	h.events.Publish(r.Context(), events.New(events.UserFollowed, f.FollowerID, f.UserID))
	jsonutil.WriteJSON(w, http.StatusCreated, f)
}

func (h *Handler) GetFollowers(w http.ResponseWriter, r *http.Request) {
	id := r.URL.Path[len("/followers/"):]
	followers, err := h.svc.GetFollowers(r.Context(), id)
	if err != nil {
		jsonutil.WriteError(w, http.StatusInternalServerError, err.Error())
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, followers)
}

func (h *Handler) GetFollowing(w http.ResponseWriter, r *http.Request) {
	id := r.URL.Path[len("/following/"):]
	following, err := h.svc.GetFollowing(r.Context(), id)
	if err != nil {
		jsonutil.WriteError(w, http.StatusInternalServerError, err.Error())
		return
	}
	jsonutil.WriteJSON(w, http.StatusOK, following)
}

func (h *Handler) Unfollow(w http.ResponseWriter, r *http.Request) {
	var in FollowInput
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&in); err != nil {
		jsonutil.WriteError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}
	in.FollowerID = auth.UserID(r.Context())
	err := h.svc.Unfollow(r.Context(), in)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			jsonutil.WriteError(w, http.StatusNotFound, "follow relationship not found")
		} else {
			jsonutil.WriteError(w, http.StatusInternalServerError, err.Error())
		}
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
