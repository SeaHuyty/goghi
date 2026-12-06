package session

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"errors"
	"time"
)

type Store interface {
	Create(ctx context.Context, userID, familyID, token string, expiresAt time.Time) error
	Rotate(ctx context.Context, token, next string, nextExpiresAt time.Time, grace time.Duration) (string, error)
	RevokeFamily(ctx context.Context, token string) error
}

func hashToken(token string) []byte {
	h := sha256.Sum256([]byte(token))
	return h[:]
}

type PostgresStore struct {
	db *sql.DB
}

func NewPostgresStore(db *sql.DB) *PostgresStore { return &PostgresStore{db: db} }

func (s *PostgresStore) Create(ctx context.Context, userID, familyID, token string, expiresAt time.Time) error {
	_, err := s.db.ExecContext(ctx,
		`INSERT INTO refresh_tokens (user_id, family_id, token_hash, expires_at)
		 VALUES ($1, COALESCE(NULLIF($2, '')::uuid, gen_random_uuid()), $3, $4)`,
		userID, familyID, hashToken(token), expiresAt)
	return err
}

func (s *PostgresStore) Rotate(ctx context.Context, token, next string, nextExpiresAt time.Time, grace time.Duration) (string, error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return "", err
	}
	defer tx.Rollback()

	var (
		id, userID, familyID string
		expiresAt            time.Time
		rotatedAt, revokedAt sql.NullTime
		now                  time.Time
	)
	err = tx.QueryRowContext(ctx,
		`SELECT id, user_id, family_id, expires_at, rotated_at, revoked_at, now()
		 FROM refresh_tokens WHERE token_hash = $1 FOR UPDATE`,
		hashToken(token),
	).Scan(&id, &userID, &familyID, &expiresAt, &rotatedAt, &revokedAt, &now)
	if errors.Is(err, sql.ErrNoRows) {
		return "", ErrInvalidRefreshToken
	}
	if err != nil {
		return "", err
	}

	switch {
	case revokedAt.Valid, !now.Before(expiresAt):
		return "", ErrInvalidRefreshToken
	case rotatedAt.Valid && now.Sub(rotatedAt.Time) > grace:
		if _, err := tx.ExecContext(ctx,
			`UPDATE refresh_tokens SET revoked_at = now() WHERE family_id = $1 AND revoked_at IS NULL`,
			familyID); err != nil {
			return "", err
		}
		if err := tx.Commit(); err != nil {
			return "", err
		}
		return "", ErrInvalidRefreshToken
	}

	if _, err := tx.ExecContext(ctx,
		`UPDATE refresh_tokens SET rotated_at = COALESCE(rotated_at, now()) WHERE id = $1`, id); err != nil {
		return "", err
	}
	if _, err := tx.ExecContext(ctx,
		`INSERT INTO refresh_tokens (user_id, family_id, token_hash, expires_at) VALUES ($1, $2, $3, $4)`,
		userID, familyID, hashToken(next), nextExpiresAt); err != nil {
		return "", err
	}
	return userID, tx.Commit()
}

func (s *PostgresStore) RevokeFamily(ctx context.Context, token string) error {
	_, err := s.db.ExecContext(ctx,
		`UPDATE refresh_tokens SET revoked_at = now()
		 WHERE revoked_at IS NULL
		   AND family_id = (SELECT family_id FROM refresh_tokens WHERE token_hash = $1)`,
		hashToken(token))
	return err
}

func (s *PostgresStore) DeleteExpired(ctx context.Context) (int64, error) {
	res, err := s.db.ExecContext(ctx,
		`DELETE FROM refresh_tokens WHERE expires_at < now() - interval '1 day'`)
	if err != nil {
		return 0, err
	}
	return res.RowsAffected()
}
