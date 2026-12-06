package common

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"regexp"
	"strconv"

	"github.com/SeaHuyty/goghi/services/post-service/internal/jsonutil"
	"github.com/jackc/pgx/v5/pgconn"
)

var (
	ErrNotFound     = errors.New("not found")
	ErrInvalidInput = errors.New("invalid input")
	ErrConflict     = errors.New("already exists")
	ErrForbidden    = errors.New("you can only delete your own content")
)

var uuidRe = regexp.MustCompile(`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`)

func ValidUUID(id string) bool { return uuidRe.MatchString(id) }

func IsFKViolation(err error) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "23503"
}

func Offset(page, size int) int {
	if page < 0 {
		page = 0
	}
	return page * size
}

func DeleteByID(ctx context.Context, db *sql.DB, query, id string) error {
	if !ValidUUID(id) {
		return ErrNotFound
	}
	res, err := db.ExecContext(ctx, query, id)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return ErrNotFound
	}
	return nil
}

func DeleteOwned(ctx context.Context, db *sql.DB, deleteQuery, existsQuery, id, actorID string) error {
	if !ValidUUID(id) {
		return ErrNotFound
	}
	if !ValidUUID(actorID) {
		return ErrForbidden
	}
	res, err := db.ExecContext(ctx, deleteQuery, id, actorID)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n > 0 {
		return nil
	}
	var exists bool
	if err := db.QueryRowContext(ctx, existsQuery, id).Scan(&exists); err != nil {
		return err
	}
	if exists {
		return ErrForbidden
	}
	return ErrNotFound
}

func Decode(w http.ResponseWriter, r *http.Request, v any) bool {
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(v); err != nil {
		jsonutil.WriteError(w, http.StatusBadRequest, "invalid JSON body")
		return false
	}
	return true
}

func PageParam(w http.ResponseWriter, r *http.Request) (int, bool) {
	raw := r.URL.Query().Get("page")
	if raw == "" {
		return 0, true
	}
	page, err := strconv.Atoi(raw)
	if err != nil || page < 0 {
		jsonutil.WriteError(w, http.StatusBadRequest, "invalid page parameter")
		return 0, false
	}
	return page, true
}

func WriteServiceError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, ErrInvalidInput):
		jsonutil.WriteError(w, http.StatusBadRequest, err.Error())
	case errors.Is(err, ErrNotFound):
		jsonutil.WriteError(w, http.StatusNotFound, err.Error())
	case errors.Is(err, ErrConflict):
		jsonutil.WriteError(w, http.StatusConflict, err.Error())
	case errors.Is(err, ErrForbidden):
		jsonutil.WriteError(w, http.StatusForbidden, err.Error())
	default:
		jsonutil.WriteError(w, http.StatusInternalServerError, "internal server error")
	}
}
