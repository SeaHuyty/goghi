package user

import (
	"context"
	"database/sql"
	"errors"
	"strings"

	"golang.org/x/crypto/bcrypt"
)

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

func (s *Service) Create(ctx context.Context, in UserInput) (*User, error) {
	in.Name = strings.TrimSpace(in.Name)
	in.Email = strings.ToLower(strings.TrimSpace(in.Email))
	if in.Name == "" || in.Email == "" || in.Password == "" {
		return nil, ErrInvalidInput
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	var u User
	err = s.db.QueryRowContext(ctx,
		`INSERT INTO users (name, bio, image_url, email, password)
		 VALUES ($1, $2, NULLIF($3, ''), $4, $5)
		 RETURNING id, name, COALESCE(bio, ''), COALESCE(image_url, ''), email, created_at, updated_at`,
		in.Name, in.Bio, in.ImageURL, in.Email, string(hash),
	).Scan(&u.ID, &u.Name, &u.Bio, &u.ImageURL, &u.Email, &u.CreatedAt, &u.UpdatedAt)
	if err != nil {
		if strings.Contains(err.Error(), "SQLSTATE 23505") {
			return nil, ErrEmailTaken
		}
		return nil, err
	}
	return &u, nil
}

func (s *Service) Get(ctx context.Context, id string) (*User, error) {
	var u User
	err := s.db.QueryRowContext(ctx,
		`SELECT  id, name, COALESCE(bio, ''), COALESCE(image_url, ''), email, created_at, updated_at
		 FROM users WHERE id = $1`, id,
	).Scan(&u.ID, &u.Name, &u.Bio, &u.ImageURL, &u.Email, &u.CreatedAt, &u.UpdatedAt)

	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &u, nil
}

const maxSearchResults = 20

var likeEscaper = strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`)

// Search returns users whose name contains q (case-insensitive), names that start with q first.
func (s *Service) Search(ctx context.Context, q string) ([]UserSummary, error) {
	q = strings.TrimSpace(q)
	if q == "" {
		return []UserSummary{}, nil
	}
	esc := likeEscaper.Replace(q)
	rows, err := s.db.QueryContext(ctx,
		`SELECT id, name, COALESCE(image_url, '') FROM users
		 WHERE name ILIKE '%' || $1 || '%'
		 ORDER BY (name ILIKE $1 || '%') DESC, name
		 LIMIT $2`, esc, maxSearchResults)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []UserSummary{}
	for rows.Next() {
		var u UserSummary
		if err := rows.Scan(&u.ID, &u.Name, &u.ImageURL); err != nil {
			return nil, err
		}
		out = append(out, u)
	}
	return out, rows.Err()
}

func (s *Service) Update(ctx context.Context, id string, in UserInput) (*User, error) {
	in.Name = strings.TrimSpace(in.Name)
	in.Email = strings.ToLower(strings.TrimSpace(in.Email))
	if in.Name == "" || in.Email == "" {
		return nil, ErrInvalidInput
	}
	hash := ""
	if in.Password != "" {
		h, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
		if err != nil {
			return nil, err
		}
		hash = string(h)
	}

	var u User
	err := s.db.QueryRowContext(ctx,
		`UPDATE users SET name = $1, bio = $2, image_url = NULLIF($3, ''), email = $4,
		        password = COALESCE(NULLIF($5, ''), password), updated_at = CURRENT_TIMESTAMP
		 WHERE id = $6
		 RETURNING id, name, COALESCE(bio, ''), COALESCE(image_url, ''), email, created_at, updated_at`,
		in.Name, in.Bio, in.ImageURL, in.Email, hash, id,
	).Scan(&u.ID, &u.Name, &u.Bio, &u.ImageURL, &u.Email, &u.CreatedAt, &u.UpdatedAt)

	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrNotFound
		}
		if strings.Contains(err.Error(), "SQLSTATE 23505") {
			return nil, ErrEmailTaken
		}
		return nil, err
	}
	return &u, nil
}

var dummyHash, _ = bcrypt.GenerateFromPassword([]byte("goghi-dummy-password"), bcrypt.DefaultCost)

func (s *Service) VerifyCredentials(ctx context.Context, email, password string) (*User, error) {
	email = strings.ToLower(strings.TrimSpace(email))
	if email == "" || password == "" {
		return nil, ErrInvalidCredentials
	}
	var u User
	var hash string
	err := s.db.QueryRowContext(ctx,
		`SELECT id, name, COALESCE(bio, ''), COALESCE(image_url, ''), email, password, created_at, updated_at
		 FROM users WHERE email = $1`, email,
	).Scan(&u.ID, &u.Name, &u.Bio, &u.ImageURL, &u.Email, &hash, &u.CreatedAt, &u.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		_ = bcrypt.CompareHashAndPassword(dummyHash, []byte(password))
		return nil, ErrInvalidCredentials
	}
	if err != nil {
		return nil, err
	}
	if bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) != nil {
		return nil, ErrInvalidCredentials
	}
	return &u, nil
}

func (s *Service) Delete(ctx context.Context, id string) error {
	result, err := s.db.ExecContext(ctx, `DELETE FROM users WHERE id = $1`, id)
	if err != nil {
		return err
	}
	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rowsAffected == 0 {
		return ErrNotFound
	}
	return nil
}
