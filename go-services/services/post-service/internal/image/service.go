package image

import (
	"context"
	"database/sql"
	"errors"
	"net/url"
	"strings"

	"github.com/SeaHuyty/goghi/services/post-service/internal/common"
)

const MaxPerPost = 10

const (
	DefaultRandom = 30
	MaxRandom     = 60
)

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

func validURL(raw string) bool {
	u, err := url.ParseRequestURI(raw)
	return err == nil && (u.Scheme == "http" || u.Scheme == "https") && u.Host != ""
}

func ValidateAll(in []Input) error {
	if len(in) > MaxPerPost {
		return common.ErrInvalidInput
	}
	for i := range in {
		in[i].URL = strings.TrimSpace(in[i].URL)
		if !validURL(in[i].URL) {
			return common.ErrInvalidInput
		}
	}
	return nil
}

func InsertTx(ctx context.Context, tx *sql.Tx, postID string, in []Input) ([]Image, error) {
	images := make([]Image, 0, len(in))
	for _, im := range in {
		var img Image
		err := tx.QueryRowContext(ctx,
			`INSERT INTO post_images (post_id, image_url) VALUES ($1, $2)
			 RETURNING id, post_id, image_url, created_at`,
			postID, im.URL,
		).Scan(&img.ID, &img.PostID, &img.URL, &img.CreatedAt)
		if err != nil {
			return nil, err
		}
		images = append(images, img)
	}
	return images, nil
}

// Random returns up to limit images in random order. A full random sort is fine at this size.
func (s *Service) Random(ctx context.Context, limit int) ([]Image, error) {
	rows, err := s.db.QueryContext(ctx,
		`SELECT id, post_id, image_url, created_at FROM post_images ORDER BY random() LIMIT $1`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	images := make([]Image, 0, limit)
	for rows.Next() {
		var img Image
		if err := rows.Scan(&img.ID, &img.PostID, &img.URL, &img.CreatedAt); err != nil {
			return nil, err
		}
		images = append(images, img)
	}
	return images, rows.Err()
}

func ForPosts(ctx context.Context, db *sql.DB, postIDs []string) (map[string][]Image, error) {
	out := make(map[string][]Image, len(postIDs))
	if len(postIDs) == 0 {
		return out, nil
	}
	rows, err := db.QueryContext(ctx,
		`SELECT id, post_id, image_url, created_at FROM post_images
		 WHERE post_id::text = ANY($1) ORDER BY created_at, id`, postIDs)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	for rows.Next() {
		var img Image
		if err := rows.Scan(&img.ID, &img.PostID, &img.URL, &img.CreatedAt); err != nil {
			return nil, err
		}
		out[img.PostID] = append(out[img.PostID], img)
	}
	return out, rows.Err()
}

func (s *Service) Add(ctx context.Context, postID, actorID string, in Input) (*Image, error) {
	in.URL = strings.TrimSpace(in.URL)
	if !validURL(in.URL) {
		return nil, common.ErrInvalidInput
	}
	if !common.ValidUUID(postID) {
		return nil, common.ErrNotFound
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	var owner string
	if err := tx.QueryRowContext(ctx, `SELECT user_id FROM posts WHERE id = $1 FOR UPDATE`, postID).Scan(&owner); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, common.ErrNotFound
		}
		return nil, err
	}
	if owner != actorID {
		return nil, common.ErrForbidden
	}
	var count int
	if err := tx.QueryRowContext(ctx, `SELECT COUNT(*) FROM post_images WHERE post_id = $1`, postID).Scan(&count); err != nil {
		return nil, err
	}
	if count >= MaxPerPost {
		return nil, common.ErrInvalidInput
	}

	imgs, err := InsertTx(ctx, tx, postID, []Input{in})
	if err != nil {
		return nil, err
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return &imgs[0], nil
}

func (s *Service) Delete(ctx context.Context, id, actorID string) error {
	return common.DeleteOwned(ctx, s.db,
		`DELETE FROM post_images i USING posts p
		 WHERE i.id = $1 AND p.id = i.post_id AND p.user_id = $2`,
		`SELECT EXISTS (SELECT 1 FROM post_images WHERE id = $1)`,
		id, actorID)
}
