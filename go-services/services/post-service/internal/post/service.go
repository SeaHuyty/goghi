package post

import (
	"context"
	"database/sql"
	"errors"

	"github.com/jackc/pgx/v5/pgconn"

	"github.com/SeaHuyty/goghi/services/post-service/internal/common"
	"github.com/SeaHuyty/goghi/services/post-service/internal/image"
)

const (
	pageSize   = 30
	maxCaption = 5000
	maxIDs     = 50
)

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

// Counts are computed from the likes, comments and posts tables (same database).
// $1 is always the viewer's user id, or NULL when the request names no viewer
// (then both EXISTS columns are false and are left out of the JSON).
const postSelect = `SELECT p.id, p.caption, p.user_id, p.repost_of, p.music_url, p.created_at, p.updated_at,
	(SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id),
	(SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id),
	(SELECT COUNT(*) FROM posts r WHERE r.repost_of = p.id),
	EXISTS (SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = $1::uuid),
	EXISTS (SELECT 1 FROM posts r WHERE r.repost_of = p.id AND r.user_id = $1::uuid AND r.caption = '')
	FROM posts p`

// viewerArg turns ?viewer= into the $1 argument: a valid UUID, or NULL.
func viewerArg(viewer string) any {
	if common.ValidUUID(viewer) {
		return viewer
	}
	return nil
}

func (s *Service) query(ctx context.Context, viewer string, withOriginals bool, query string, args ...any) ([]*Post, error) {
	v := viewerArg(viewer)
	rows, err := s.db.QueryContext(ctx, query, append([]any{v}, args...)...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	posts := []*Post{}
	ids := []string{}
	for rows.Next() {
		var p Post
		var liked, reposted bool
		if err := rows.Scan(&p.ID, &p.Caption, &p.UserID, &p.RepostOf, &p.MusicURL, &p.CreatedAt, &p.UpdatedAt,
			&p.LikeCount, &p.CommentCount, &p.RepostCount, &liked, &reposted); err != nil {
			return nil, err
		}
		if v != nil {
			p.LikedByMe, p.RepostedByMe = &liked, &reposted
		}
		posts = append(posts, &p)
		ids = append(ids, p.ID)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	imgs, err := image.ForPosts(ctx, s.db, ids)
	if err != nil {
		return nil, err
	}
	for _, p := range posts {
		p.Images = imgs[p.ID]
		if p.Images == nil {
			p.Images = []image.Image{}
		}
	}

	if withOriginals {
		if err := s.attachOriginals(ctx, viewer, posts); err != nil {
			return nil, err
		}
	}
	return posts, nil
}

// attachOriginals loads, in one query, the posts that the given reposts share.
func (s *Service) attachOriginals(ctx context.Context, viewer string, posts []*Post) error {
	ids := []string{}
	for _, p := range posts {
		if p.RepostOf != nil {
			ids = append(ids, *p.RepostOf)
		}
	}
	if len(ids) == 0 {
		return nil
	}
	originals, err := s.query(ctx, viewer, false, postSelect+` WHERE p.id = ANY($2::uuid[])`, ids)
	if err != nil {
		return err
	}
	byID := make(map[string]*Post, len(originals))
	for _, o := range originals {
		byID[o.ID] = o
	}
	for _, p := range posts {
		if p.RepostOf != nil {
			p.Original = byID[*p.RepostOf]
		}
	}
	return nil
}

func (s *Service) Create(ctx context.Context, in Input) (*Post, error) {
	if err := normalize(&in); err != nil {
		return nil, err
	}
	if err := image.ValidateAll(in.Images); err != nil {
		return nil, err
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	var repostOf *string
	if in.RepostOf != "" {
		var caption string
		var targetRepostOf *string
		err := tx.QueryRowContext(ctx, `SELECT caption, repost_of FROM posts WHERE id = $1`, in.RepostOf).
			Scan(&caption, &targetRepostOf)
		if errors.Is(err, sql.ErrNoRows) {
			return nil, common.ErrNotFound
		}
		if err != nil {
			return nil, err
		}
		target := repostTarget(in.RepostOf, caption, targetRepostOf)
		repostOf = &target
	}

	var p Post
	err = tx.QueryRowContext(ctx,
		`INSERT INTO posts (caption, user_id, music_url, repost_of) VALUES ($1, $2, NULLIF($3, ''), $4)
		 RETURNING id, caption, user_id, repost_of, music_url, created_at, updated_at`,
		in.Caption, in.UserID, in.MusicURL, repostOf,
	).Scan(&p.ID, &p.Caption, &p.UserID, &p.RepostOf, &p.MusicURL, &p.CreatedAt, &p.UpdatedAt)
	if err != nil {
		if isUniqueViolation(err) {
			return nil, common.ErrConflict // already reposted
		}
		if common.IsFKViolation(err) {
			return nil, common.ErrNotFound
		}
		return nil, err
	}
	if p.Images, err = image.InsertTx(ctx, tx, p.ID, in.Images); err != nil {
		return nil, err
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	if p.RepostOf != nil {
		if err := s.attachOriginals(ctx, "", []*Post{&p}); err != nil {
			return nil, err
		}
	}
	return &p, nil
}

// UndoRepost deletes the user's plain repost of a post.
func (s *Service) UndoRepost(ctx context.Context, postID string, in UndoRepostInput) error {
	if !common.ValidUUID(in.UserID) {
		return common.ErrInvalidInput
	}
	if !common.ValidUUID(postID) {
		return common.ErrNotFound
	}
	res, err := s.db.ExecContext(ctx,
		`DELETE FROM posts WHERE repost_of = $1 AND user_id = $2 AND caption = ''`, postID, in.UserID)
	if err != nil {
		return err
	}
	if n, err := res.RowsAffected(); err != nil {
		return err
	} else if n == 0 {
		return common.ErrNotFound
	}
	return nil
}

func (s *Service) Get(ctx context.Context, id, viewer string) (*Post, error) {
	if !common.ValidUUID(id) {
		return nil, common.ErrNotFound
	}
	posts, err := s.query(ctx, viewer, true, postSelect+` WHERE p.id = $2`, id)
	if err != nil {
		return nil, err
	}
	if len(posts) == 0 {
		return nil, common.ErrNotFound
	}
	return posts[0], nil
}

func (s *Service) ListByUser(ctx context.Context, userID, viewer string, page int) ([]*Post, error) {
	if !common.ValidUUID(userID) {
		return nil, common.ErrInvalidInput
	}
	return s.query(ctx, viewer, true,
		postSelect+` WHERE p.user_id = $2 ORDER BY p.created_at DESC LIMIT $3 OFFSET $4`,
		userID, pageSize, common.Offset(page, pageSize))
}

func (s *Service) List(ctx context.Context, viewer string, page int) ([]*Post, error) {
	return s.query(ctx, viewer, true,
		postSelect+` ORDER BY p.created_at DESC LIMIT $2 OFFSET $3`,
		pageSize, common.Offset(page, pageSize))
}

// ListByIDs returns the posts with the given ids in the same order. Missing ids are skipped.
func (s *Service) ListByIDs(ctx context.Context, ids []string, viewer string) ([]*Post, error) {
	found, err := s.query(ctx, viewer, true, postSelect+` WHERE p.id = ANY($2::uuid[])`, ids)
	if err != nil {
		return nil, err
	}
	byID := make(map[string]*Post, len(found))
	for _, p := range found {
		byID[p.ID] = p
	}
	posts := make([]*Post, 0, len(found))
	for _, id := range ids {
		if p, ok := byID[id]; ok {
			posts = append(posts, p)
		}
	}
	return posts, nil
}

func (s *Service) Delete(ctx context.Context, id, actorID string) error {
	return common.DeleteOwned(ctx, s.db,
		`DELETE FROM posts WHERE id = $1 AND user_id = $2`,
		`SELECT EXISTS (SELECT 1 FROM posts WHERE id = $1)`,
		id, actorID)
}

func isUniqueViolation(err error) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "23505"
}
