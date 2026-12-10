package auth

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"golang.org/x/crypto/bcrypt"

	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/shared"
)

type Role string

const (
	RoleVisitor Role = "visitor"
	RoleMember  Role = "member"
	RoleAdmin   Role = "admin"
)

type User struct {
	ID        uuid.UUID `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	Role      Role      `json:"role"`
	IsBlocked bool      `json:"is_blocked"`
}

type AuthResult struct {
	User  User   `json:"user"`
	Token string `json:"token"`
}

type Store interface {
	CreateUser(ctx context.Context, arg db.CreateUserParams) (db.User, error)
	GetUserByEmail(ctx context.Context, email string) (db.User, error)
	GetUserByID(ctx context.Context, id uuid.UUID) (db.User, error)
	ListUsers(ctx context.Context) ([]db.ListUsersRow, error)
	UpdateUserRole(ctx context.Context, arg db.UpdateUserRoleParams) (db.UpdateUserRoleRow, error)
	SetUserBlocked(ctx context.Context, arg db.SetUserBlockedParams) (db.SetUserBlockedRow, error)
	CreateSession(ctx context.Context, arg db.CreateSessionParams) (db.Session, error)
	GetSessionUser(ctx context.Context, token string) (db.GetSessionUserRow, error)
	DeleteSession(ctx context.Context, token string) error
	DeleteSessionsByUser(ctx context.Context, userID uuid.UUID) error
}

type Service struct {
	store Store
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

func generateToken() (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}

// Register creates a new member account and issues a session token.
// Requires: non-empty name, valid unique email, password >= 6 chars.
// Effects: stores bcrypt-hashed user with role "member" and creates 7-day session.
func (s *Service) Register(ctx context.Context, name, email, password string) (AuthResult, error) {
	name = strings.TrimSpace(name)
	email = strings.TrimSpace(strings.ToLower(email))
	if len(name) < 2 || !strings.Contains(email, "@") || len(password) < 6 {
		return AuthResult{}, shared.ErrValidation
	}

	if _, err := s.store.GetUserByEmail(ctx, email); err == nil {
		return AuthResult{}, shared.ErrConflict
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return AuthResult{}, err
	}

	u, err := s.store.CreateUser(ctx, db.CreateUserParams{
		ID:           uuid.New(),
		Name:         name,
		Email:        email,
		PasswordHash: string(hash),
		Role:         string(RoleMember),
	})
	if err != nil {
		return AuthResult{}, err
	}

	token, err := generateToken()
	if err != nil {
		return AuthResult{}, err
	}
	if _, err := s.store.CreateSession(ctx, db.CreateSessionParams{
		Token:     token,
		UserID:    u.ID,
		ExpiresAt: time.Now().Add(7 * 24 * time.Hour),
	}); err != nil {
		return AuthResult{}, err
	}

	return AuthResult{
		User: User{
			ID:    u.ID,
			Name:  u.Name,
			Email: u.Email,
			Role:  Role(u.Role),
		},
		Token: token,
	}, nil
}

// Login authenticates an existing user and issues a new session token.
// Requires: matching email and bcrypt password.
// Effects: creates a 7-day session token and returns user + token.
func (s *Service) Login(ctx context.Context, email, password string) (AuthResult, error) {
	email = strings.TrimSpace(strings.ToLower(email))
	if email == "" || password == "" {
		return AuthResult{}, shared.ErrValidation
	}

	u, err := s.store.GetUserByEmail(ctx, email)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return AuthResult{}, shared.ErrUnauthorized
		}
		return AuthResult{}, shared.ErrUnauthorized
	}

	if u.IsBlocked {
		return AuthResult{}, shared.ErrForbidden
	}

	if err := bcrypt.CompareHashAndPassword([]byte(u.PasswordHash), []byte(password)); err != nil {
		return AuthResult{}, shared.ErrUnauthorized
	}

	token, err := generateToken()
	if err != nil {
		return AuthResult{}, err
	}
	if _, err := s.store.CreateSession(ctx, db.CreateSessionParams{
		Token:     token,
		UserID:    u.ID,
		ExpiresAt: time.Now().Add(7 * 24 * time.Hour),
	}); err != nil {
		return AuthResult{}, err
	}

	return AuthResult{
		User: User{
			ID:    u.ID,
			Name:  u.Name,
			Email: u.Email,
			Role:  Role(u.Role),
		},
		Token: token,
	}, nil
}

// Logout invalidates the given session token.
func (s *Service) Logout(ctx context.Context, token string) error {
	if strings.TrimSpace(token) == "" {
		return nil
	}
	return s.store.DeleteSession(ctx, token)
}

// ValidateSession resolves an active, non-expired session token into a User.
func (s *Service) ValidateSession(ctx context.Context, token string) (User, error) {
	if strings.TrimSpace(token) == "" {
		return User{}, shared.ErrUnauthorized
	}
	row, err := s.store.GetSessionUser(ctx, token)
	if err != nil {
		return User{}, shared.ErrUnauthorized
	}
	if row.IsBlocked || row.ExpiresAt.Before(time.Now()) {
		return User{}, shared.ErrUnauthorized
	}
	return User{
		ID:        row.ID,
		Name:      row.Name,
		Email:     row.Email,
		Role:      Role(row.Role),
		IsBlocked: row.IsBlocked,
	}, nil
}

// GetUser fetches a user by ID.
func (s *Service) GetUser(ctx context.Context, id uuid.UUID) (User, error) {
	u, err := s.store.GetUserByID(ctx, id)
	if err != nil {
		return User{}, shared.ErrNotFound
	}
	return User{
		ID:        u.ID,
		Name:      u.Name,
		Email:     u.Email,
		Role:      Role(u.Role),
		IsBlocked: u.IsBlocked,
	}, nil
}

// ListUsers returns all registered users.
func (s *Service) ListUsers(ctx context.Context) ([]User, error) {
	rows, err := s.store.ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]User, 0, len(rows))
	for _, r := range rows {
		out = append(out, User{
			ID:        r.ID,
			Name:      r.Name,
			Email:     r.Email,
			Role:      Role(r.Role),
			IsBlocked: r.IsBlocked,
		})
	}
	return out, nil
}

// UpdateUserRole updates a user's role.
// Requires: role in {visitor, member, admin}.
func (s *Service) UpdateUserRole(ctx context.Context, userID uuid.UUID, role Role) (User, error) {
	if role != RoleVisitor && role != RoleMember && role != RoleAdmin {
		return User{}, shared.ErrValidation
	}
	row, err := s.store.UpdateUserRole(ctx, db.UpdateUserRoleParams{
		ID:   userID,
		Role: string(role),
	})
	if err != nil {
		return User{}, shared.ErrNotFound
	}
	return User{
		ID:        row.ID,
		Name:      row.Name,
		Email:     row.Email,
		Role:      Role(row.Role),
		IsBlocked: row.IsBlocked,
	}, nil
}

// SetUserBlocked blocks or unblocks a user account and revokes active sessions when blocked.
func (s *Service) SetUserBlocked(ctx context.Context, userID uuid.UUID, blocked bool) (User, error) {
	row, err := s.store.SetUserBlocked(ctx, db.SetUserBlockedParams{
		ID:        userID,
		IsBlocked: blocked,
	})
	if err != nil {
		return User{}, shared.ErrNotFound
	}
	if blocked {
		_ = s.store.DeleteSessionsByUser(ctx, userID)
	}
	return User{
		ID:        row.ID,
		Name:      row.Name,
		Email:     row.Email,
		Role:      Role(row.Role),
		IsBlocked: row.IsBlocked,
	}, nil
}
