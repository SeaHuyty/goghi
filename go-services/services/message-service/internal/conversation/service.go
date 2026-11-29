package conversation

import (
	"context"
	"database/sql"
	"errors"
	"strings"

	"github.com/SeaHuyty/goghi/services/message-service/internal/common"
)

const pageSize = 50

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

const selectFor = `SELECT c.id, c.user_a, c.user_b, c.created_at, c.last_message_at,
	m.id, m.sender_id, m.content, m.created_at,
	(SELECT COUNT(*) FROM messages u
	  WHERE u.conversation_id = c.id AND u.sender_id <> $1 AND u.read_at IS NULL)
FROM conversations c
LEFT JOIN LATERAL (
	SELECT id, sender_id, content, created_at FROM messages
	WHERE conversation_id = c.id ORDER BY created_at DESC, id DESC LIMIT 1
) m ON true`

func scan(row interface{ Scan(...any) error }, userID string) (*Conversation, error) {
	var c Conversation
	var mID, mSender, mContent sql.NullString
	var mAt sql.NullTime
	if err := row.Scan(&c.ID, &c.UserIDs[0], &c.UserIDs[1], &c.CreatedAt, &c.LastMessageAt,
		&mID, &mSender, &mContent, &mAt, &c.UnreadCount); err != nil {
		return nil, err
	}
	if mID.Valid {
		c.LastMessage = &LastMessage{ID: mID.String, SenderID: mSender.String, Content: mContent.String, CreatedAt: mAt.Time}
	}
	c.OtherUserID = c.UserIDs[0]
	if strings.EqualFold(c.UserIDs[0], userID) {
		c.OtherUserID = c.UserIDs[1]
	}
	return &c, nil
}

func (s *Service) Open(ctx context.Context, in OpenInput) (c *Conversation, created bool, err error) {
	in.UserID = strings.ToLower(strings.TrimSpace(in.UserID))
	in.OtherUserID = strings.ToLower(strings.TrimSpace(in.OtherUserID))
	if !common.ValidUUID(in.UserID) || !common.ValidUUID(in.OtherUserID) || in.UserID == in.OtherUserID {
		return nil, false, common.ErrInvalidInput
	}

	var id string
	err = s.db.QueryRowContext(ctx,
		`INSERT INTO conversations (user_a, user_b)
		 VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid))
		 ON CONFLICT (user_a, user_b) DO UPDATE SET user_a = EXCLUDED.user_a
		 RETURNING id, (xmax = 0)`,
		in.UserID, in.OtherUserID,
	).Scan(&id, &created)
	if err != nil {
		return nil, false, err
	}
	c, err = s.Get(ctx, id, in.UserID)
	return c, created, err
}

// Get returns one conversation, as seen by userID, who must be a participant.
func (s *Service) Get(ctx context.Context, id, userID string) (*Conversation, error) {
	if !common.ValidUUID(userID) {
		return nil, common.ErrInvalidInput
	}
	if !common.ValidUUID(id) {
		return nil, common.ErrNotFound
	}
	c, err := scan(s.db.QueryRowContext(ctx, selectFor+` WHERE c.id = $2`, userID, id), userID)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, common.ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	if !strings.EqualFold(c.UserIDs[0], userID) && !strings.EqualFold(c.UserIDs[1], userID) {
		return nil, common.ErrForbidden
	}
	return c, nil
}

// ListForUser returns userID's conversations, most recently active first.
func (s *Service) ListForUser(ctx context.Context, userID string, page int) ([]*Conversation, error) {
	if !common.ValidUUID(userID) {
		return nil, common.ErrInvalidInput
	}
	rows, err := s.db.QueryContext(ctx,
		selectFor+` WHERE c.user_a = $1 OR c.user_b = $1
		ORDER BY c.last_message_at DESC, c.id LIMIT $2 OFFSET $3`,
		userID, pageSize, common.Offset(page, pageSize))
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []*Conversation{}
	for rows.Next() {
		c, err := scan(rows, userID)
		if err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, rows.Err()
}
