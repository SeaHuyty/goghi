package notification

import (
	"context"
	"database/sql"
	"errors"
	"regexp"
	"time"

	"github.com/SeaHuyty/goghi/internal/events"
)

const pageSize = 30

var (
	ErrNotFound = errors.New("notification not found")

	uuidRe = regexp.MustCompile(`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`)
)

var notifiable = map[string]bool{
	events.PostLiked:      true,
	events.PostCommented:  true,
	events.CommentReplied: true,
	events.UserFollowed:   true,
	events.PostReposted:   true,
}

type Notification struct {
	ID        string     `json:"id"`
	Type      string     `json:"type"`
	ActorID   string     `json:"actor_id"`
	PostID    *string    `json:"post_id"`
	CommentID *string    `json:"comment_id"`
	ReadAt    *time.Time `json:"read_at"`
	CreatedAt time.Time  `json:"created_at"`
}

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service { return &Service{db: db} }

func ShouldStore(e events.Event) bool {
	if !notifiable[e.Type] || !uuidRe.MatchString(e.RecipientID) || !uuidRe.MatchString(e.ActorID) {
		return false
	}
	if e.RecipientID == e.ActorID {
		return false
	}
	return (e.PostID == "" || uuidRe.MatchString(e.PostID)) && (e.CommentID == "" || uuidRe.MatchString(e.CommentID))
}

func (s *Service) HandleEvent(ctx context.Context, e events.Event) error {
	if !ShouldStore(e) {
		return events.ErrSkip
	}
	_, err := s.db.ExecContext(ctx,
		`INSERT INTO notifications (event_id, user_id, actor_id, type, post_id, comment_id, created_at)
		 VALUES ($1, $2, $3, $4, NULLIF($5, '')::uuid, NULLIF($6, '')::uuid, $7)
		 ON CONFLICT (event_id) DO NOTHING`,
		e.ID, e.RecipientID, e.ActorID, e.Type, e.PostID, e.CommentID, e.OccurredAt)
	return err
}

func (s *Service) List(ctx context.Context, userID string, page int) ([]*Notification, error) {
	if page < 0 {
		page = 0
	}
	rows, err := s.db.QueryContext(ctx,
		`SELECT id, type, actor_id, post_id, comment_id, read_at, created_at
		 FROM notifications WHERE user_id = $1
		 ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3`,
		userID, pageSize, page*pageSize)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []*Notification{}
	for rows.Next() {
		var n Notification
		if err := rows.Scan(&n.ID, &n.Type, &n.ActorID, &n.PostID, &n.CommentID, &n.ReadAt, &n.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, &n)
	}
	return out, rows.Err()
}

func (s *Service) UnreadCount(ctx context.Context, userID string) (int, error) {
	var n int
	err := s.db.QueryRowContext(ctx,
		`SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND read_at IS NULL`, userID).Scan(&n)
	return n, err
}

func (s *Service) MarkAllRead(ctx context.Context, userID string) error {
	_, err := s.db.ExecContext(ctx,
		`UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL`, userID)
	return err
}

func (s *Service) MarkRead(ctx context.Context, userID, id string) error {
	if !uuidRe.MatchString(id) {
		return ErrNotFound
	}
	res, err := s.db.ExecContext(ctx,
		`UPDATE notifications SET read_at = COALESCE(read_at, now()) WHERE id = $1 AND user_id = $2`, id, userID)
	if err != nil {
		return err
	}
	if n, err := res.RowsAffected(); err != nil {
		return err
	} else if n == 0 {
		return ErrNotFound
	}
	return nil
}
