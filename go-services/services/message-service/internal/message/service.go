package message

import (
	"context"
	"database/sql"
	"errors"
	"strings"
	"unicode/utf8"

	"github.com/SeaHuyty/goghi/services/message-service/internal/common"
)

const (
	latestSize = 50
	afterLimit = 100
	maxContent = 2000
)

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

const cols = `id, conversation_id, sender_id, content, created_at, read_at`

func (s *Service) checkParticipant(ctx context.Context, conversationID, userID string) error {
	if !common.ValidUUID(userID) {
		return common.ErrInvalidInput
	}
	if !common.ValidUUID(conversationID) {
		return common.ErrNotFound
	}
	var isMember bool
	err := s.db.QueryRowContext(ctx,
		`SELECT $2::uuid IN (user_a, user_b) FROM conversations WHERE id = $1`,
		conversationID, userID,
	).Scan(&isMember)
	if errors.Is(err, sql.ErrNoRows) {
		return common.ErrNotFound
	}
	if err != nil {
		return err
	}
	if !isMember {
		return common.ErrForbidden
	}
	return nil
}

// Send stores a message and bumps the conversation to the top of both inboxes.
func (s *Service) Send(ctx context.Context, conversationID string, in SendInput) (*Message, error) {
	in.SenderID = strings.TrimSpace(in.SenderID)
	in.Content = strings.TrimSpace(in.Content)
	if in.Content == "" || utf8.RuneCountInString(in.Content) > maxContent {
		return nil, common.ErrInvalidInput
	}
	if err := s.checkParticipant(ctx, conversationID, in.SenderID); err != nil {
		return nil, err
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	var m Message
	err = tx.QueryRowContext(ctx,
		`INSERT INTO messages (conversation_id, sender_id, content) VALUES ($1, $2, $3)
		 RETURNING `+cols,
		conversationID, in.SenderID, in.Content,
	).Scan(&m.ID, &m.ConversationID, &m.SenderID, &m.Content, &m.CreatedAt, &m.ReadAt)
	if err != nil {
		return nil, err
	}
	if _, err := tx.ExecContext(ctx,
		`UPDATE conversations SET last_message_at = $2 WHERE id = $1`,
		conversationID, m.CreatedAt); err != nil {
		return nil, err
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return &m, nil
}

func (s *Service) List(ctx context.Context, conversationID, userID, afterID string) ([]*Message, error) {
	if err := s.checkParticipant(ctx, conversationID, userID); err != nil {
		return nil, err
	}

	var rows *sql.Rows
	var err error
	if afterID == "" {
		rows, err = s.db.QueryContext(ctx,
			`SELECT `+cols+` FROM (
			   SELECT `+cols+` FROM messages WHERE conversation_id = $1
			   ORDER BY created_at DESC, id DESC LIMIT $2
			 ) latest ORDER BY created_at, id`,
			conversationID, latestSize)
	} else {
		if !common.ValidUUID(afterID) {
			return nil, common.ErrInvalidInput
		}
		rows, err = s.db.QueryContext(ctx,
			`SELECT `+cols+` FROM messages
			 WHERE conversation_id = $1 AND (created_at, id) > (
			   SELECT created_at, id FROM messages WHERE id = $2 AND conversation_id = $1)
			 ORDER BY created_at, id LIMIT $3`,
			conversationID, afterID, afterLimit)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []*Message{}
	for rows.Next() {
		var m Message
		if err := rows.Scan(&m.ID, &m.ConversationID, &m.SenderID, &m.Content, &m.CreatedAt, &m.ReadAt); err != nil {
			return nil, err
		}
		out = append(out, &m)
	}
	return out, rows.Err()
}

func (s *Service) MarkRead(ctx context.Context, conversationID string, in ReadInput) error {
	in.UserID = strings.TrimSpace(in.UserID)
	if err := s.checkParticipant(ctx, conversationID, in.UserID); err != nil {
		return err
	}
	_, err := s.db.ExecContext(ctx,
		`UPDATE messages SET read_at = now()
		 WHERE conversation_id = $1 AND sender_id <> $2 AND read_at IS NULL`,
		conversationID, in.UserID)
	return err
}
