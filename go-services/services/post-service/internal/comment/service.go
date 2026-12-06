package comment

import (
	"context"
	"database/sql"
	"errors"
	"net/url"
	"strings"

	"github.com/SeaHuyty/goghi/services/post-service/internal/common"
)

const (
	pageSize   = 50
	maxContent = 2000
)

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

const selectComment = `SELECT c.id, c.post_id, c.user_id, c.content, c.image_url, c.parent_id,
	(SELECT COUNT(*) FROM comments r WHERE r.parent_id = c.id), c.created_at
FROM comments c`

func scanComments(rows *sql.Rows) ([]*Comment, error) {
	defer rows.Close()
	comments := []*Comment{}
	for rows.Next() {
		var c Comment
		if err := rows.Scan(&c.ID, &c.PostID, &c.UserID, &c.Content, &c.ImageURL, &c.ParentID, &c.ReplyCount, &c.CreatedAt); err != nil {
			return nil, err
		}
		comments = append(comments, &c)
	}
	return comments, rows.Err()
}

func (s *Service) Add(ctx context.Context, postID string, in Input) (*Comment, error) {
	in.UserID = strings.TrimSpace(in.UserID)
	in.Content = strings.TrimSpace(in.Content)
	in.ParentID = strings.TrimSpace(in.ParentID)
	in.ImageURL = strings.TrimSpace(in.ImageURL)
	if err := validate(in); err != nil {
		return nil, err
	}
	if !common.ValidUUID(postID) {
		return nil, common.ErrNotFound
	}

	var parentID *string
	if in.ParentID != "" {
		if !common.ValidUUID(in.ParentID) {
			return nil, common.ErrInvalidInput
		}
		var top string
		err := s.db.QueryRowContext(ctx,
			`SELECT COALESCE(parent_id, id) FROM comments WHERE id = $1 AND post_id = $2`,
			in.ParentID, postID,
		).Scan(&top)
		if errors.Is(err, sql.ErrNoRows) {
			return nil, common.ErrNotFound
		}
		if err != nil {
			return nil, err
		}
		parentID = &top
	}

	var c Comment
	err := s.db.QueryRowContext(ctx,
		`INSERT INTO comments (post_id, user_id, content, image_url, parent_id) VALUES ($1, $2, $3, NULLIF($4, ''), $5)
		 RETURNING id, post_id, user_id, content, image_url, parent_id, created_at`,
		postID, in.UserID, in.Content, in.ImageURL, parentID,
	).Scan(&c.ID, &c.PostID, &c.UserID, &c.Content, &c.ImageURL, &c.ParentID, &c.CreatedAt)
	if err != nil {
		if common.IsFKViolation(err) {
			return nil, common.ErrNotFound
		}
		return nil, err
	}
	return &c, nil
}

func (s *Service) List(ctx context.Context, postID string, page int) ([]*Comment, error) {
	if !common.ValidUUID(postID) {
		return nil, common.ErrNotFound
	}
	rows, err := s.db.QueryContext(ctx,
		selectComment+` WHERE c.post_id = $1 AND c.parent_id IS NULL
		ORDER BY c.created_at, c.id LIMIT $2 OFFSET $3`,
		postID, pageSize, common.Offset(page, pageSize))
	if err != nil {
		return nil, err
	}
	return scanComments(rows)
}

func (s *Service) ListReplies(ctx context.Context, commentID string, page int) ([]*Comment, error) {
	if !common.ValidUUID(commentID) {
		return nil, common.ErrNotFound
	}
	rows, err := s.db.QueryContext(ctx,
		selectComment+` WHERE c.parent_id = $1
		ORDER BY c.created_at, c.id LIMIT $2 OFFSET $3`,
		commentID, pageSize, common.Offset(page, pageSize))
	if err != nil {
		return nil, err
	}
	return scanComments(rows)
}

func (s *Service) Delete(ctx context.Context, id, actorID string) error {
	return common.DeleteOwned(ctx, s.db,
		`DELETE FROM comments c WHERE c.id = $1
		   AND (c.user_id = $2 OR EXISTS (SELECT 1 FROM posts p WHERE p.id = c.post_id AND p.user_id = $2))`,
		`SELECT EXISTS (SELECT 1 FROM comments WHERE id = $1)`,
		id, actorID)
}

func (s *Service) Recipients(ctx context.Context, c *Comment) (postOwner, parentOwner string, err error) {
	err = s.db.QueryRowContext(ctx,
		`SELECT p.user_id, COALESCE((SELECT user_id::text FROM comments WHERE id = $2), '')
		 FROM posts p WHERE p.id = $1`,
		c.PostID, c.ParentID,
	).Scan(&postOwner, &parentOwner)
	return postOwner, parentOwner, err
}

// validate checks a new comment: a valid author, and text and/or one http(s) image
// (an /uploads URL), with the text within the limit.
func validate(in Input) error {
	if !common.ValidUUID(in.UserID) || len(in.Content) > maxContent {
		return common.ErrInvalidInput
	}
	if in.Content == "" && in.ImageURL == "" {
		return common.ErrInvalidInput
	}
	if in.ImageURL != "" {
		u, err := url.ParseRequestURI(in.ImageURL)
		if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" || len(in.ImageURL) > 500 {
			return common.ErrInvalidInput
		}
	}
	return nil
}
