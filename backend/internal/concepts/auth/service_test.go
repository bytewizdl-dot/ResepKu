package auth_test

import (
	"context"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/resepku/backend/internal/concepts/auth"
	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/shared"
)

type mockAuthStore struct {
	users    map[uuid.UUID]db.User
	byEmail  map[string]uuid.UUID
	sessions map[string]db.Session
}

func newMockAuthStore() *mockAuthStore {
	return &mockAuthStore{
		users:    make(map[uuid.UUID]db.User),
		byEmail:  make(map[string]uuid.UUID),
		sessions: make(map[string]db.Session),
	}
}

func (m *mockAuthStore) CreateUser(_ context.Context, arg db.CreateUserParams) (db.User, error) {
	u := db.User{
		ID:           arg.ID,
		Name:         arg.Name,
		Email:        arg.Email,
		PasswordHash: arg.PasswordHash,
		Role:         arg.Role,
		CreatedAt:    time.Now(),
	}
	m.users[u.ID] = u
	m.byEmail[u.Email] = u.ID
	return u, nil
}

func (m *mockAuthStore) GetUserByEmail(_ context.Context, email string) (db.User, error) {
	id, ok := m.byEmail[email]
	if !ok {
		return db.User{}, pgx.ErrNoRows
	}
	return m.users[id], nil
}

func (m *mockAuthStore) GetUserByID(_ context.Context, id uuid.UUID) (db.User, error) {
	u, ok := m.users[id]
	if !ok {
		return db.User{}, pgx.ErrNoRows
	}
	return u, nil
}

func (m *mockAuthStore) ListUsers(_ context.Context) ([]db.ListUsersRow, error) {
	out := make([]db.ListUsersRow, 0, len(m.users))
	for _, u := range m.users {
		out = append(out, db.ListUsersRow{
			ID:        u.ID,
			Name:      u.Name,
			Email:     u.Email,
			Role:      u.Role,
			CreatedAt: u.CreatedAt,
		})
	}
	return out, nil
}

func (m *mockAuthStore) UpdateUserRole(_ context.Context, arg db.UpdateUserRoleParams) (db.UpdateUserRoleRow, error) {
	u, ok := m.users[arg.ID]
	if !ok {
		return db.UpdateUserRoleRow{}, pgx.ErrNoRows
	}
	u.Role = arg.Role
	m.users[arg.ID] = u
	return db.UpdateUserRoleRow{
		ID:        u.ID,
		Name:      u.Name,
		Email:     u.Email,
		Role:      u.Role,
		CreatedAt: u.CreatedAt,
	}, nil
}

func (m *mockAuthStore) CreateSession(_ context.Context, arg db.CreateSessionParams) (db.Session, error) {
	s := db.Session{
		Token:     arg.Token,
		UserID:    arg.UserID,
		ExpiresAt: arg.ExpiresAt,
		CreatedAt: time.Now(),
	}
	m.sessions[s.Token] = s
	return s, nil
}

func (m *mockAuthStore) GetSessionUser(_ context.Context, token string) (db.GetSessionUserRow, error) {
	s, ok := m.sessions[token]
	if !ok {
		return db.GetSessionUserRow{}, pgx.ErrNoRows
	}
	u, ok := m.users[s.UserID]
	if !ok || u.IsBlocked {
		return db.GetSessionUserRow{}, pgx.ErrNoRows
	}
	return db.GetSessionUserRow{
		ID:        u.ID,
		Name:      u.Name,
		Email:     u.Email,
		Role:      u.Role,
		IsBlocked: u.IsBlocked,
		ExpiresAt: s.ExpiresAt,
	}, nil
}

func (m *mockAuthStore) DeleteSession(_ context.Context, token string) error {
	delete(m.sessions, token)
	return nil
}

func (m *mockAuthStore) SetUserBlocked(_ context.Context, arg db.SetUserBlockedParams) (db.SetUserBlockedRow, error) {
	u, ok := m.users[arg.ID]
	if !ok {
		return db.SetUserBlockedRow{}, pgx.ErrNoRows
	}
	u.IsBlocked = arg.IsBlocked
	m.users[arg.ID] = u
	return db.SetUserBlockedRow{
		ID:        u.ID,
		Name:      u.Name,
		Email:     u.Email,
		Role:      u.Role,
		IsBlocked: u.IsBlocked,
		CreatedAt: u.CreatedAt,
	}, nil
}

func (m *mockAuthStore) DeleteSessionsByUser(_ context.Context, userID uuid.UUID) error {
	for tok, s := range m.sessions {
		if s.UserID == userID {
			delete(m.sessions, tok)
		}
	}
	return nil
}

func (m *mockAuthStore) UpdateUserEmail(_ context.Context, arg db.UpdateUserEmailParams) (db.UpdateUserEmailRow, error) {
	u, ok := m.users[arg.ID]
	if !ok {
		return db.UpdateUserEmailRow{}, pgx.ErrNoRows
	}
	delete(m.byEmail, u.Email)
	u.Email = arg.Email
	m.users[arg.ID] = u
	m.byEmail[u.Email] = u.ID
	return db.UpdateUserEmailRow{
		ID:        u.ID,
		Name:      u.Name,
		Email:     u.Email,
		Role:      u.Role,
		IsBlocked: u.IsBlocked,
		CreatedAt: u.CreatedAt,
	}, nil
}

func (m *mockAuthStore) UpdateUserPassword(_ context.Context, arg db.UpdateUserPasswordParams) error {
	u, ok := m.users[arg.ID]
	if !ok {
		return pgx.ErrNoRows
	}
	u.PasswordHash = arg.PasswordHash
	m.users[arg.ID] = u
	return nil
}

func TestAuthService(t *testing.T) {
	ctx := context.Background()

	t.Run("Register/requires_valid_input_and_unique_email", func(t *testing.T) {
		svc := auth.NewService(newMockAuthStore())
		cases := []struct {
			name     string
			userName string
			email    string
			password string
			wantErr  error
		}{
			{"short name", "A", "a@b.com", "Password123!", shared.ErrValidation},
			{"invalid email", "Sari", "not-an-email", "Password123!", shared.ErrValidation},
			{"short password", "Sari", "sari@resepku.id", "123", shared.ErrValidation},
			{"valid member", "Sari Rahma", "sari@resepku.id", "Password123!", nil},
			{"duplicate email", "Sari 2", "sari@resepku.id", "Password123!", shared.ErrConflict},
		}
		for _, tc := range cases {
			t.Run(tc.name, func(t *testing.T) {
				res, err := svc.Register(ctx, tc.userName, tc.email, tc.password)
				if tc.wantErr != nil {
					if err != tc.wantErr {
						t.Fatalf("got err %v, want %v", err, tc.wantErr)
					}
					return
				}
				if err != nil {
					t.Fatalf("unexpected err: %v", err)
				}
				if res.User.Role != auth.RoleMember || res.Token == "" {
					t.Fatalf("expected member role and non-empty token, got %+v", res)
				}
			})
		}
	})

	t.Run("Login/requires_matching_credentials", func(t *testing.T) {
		svc := auth.NewService(newMockAuthStore())
		_, _ = svc.Register(ctx, "Budi", "budi@resepku.id", "Password123!")

		cases := []struct {
			name     string
			email    string
			password string
			wantErr  error
		}{
			{"empty", "", "", shared.ErrValidation},
			{"unknown email", "nobody@resepku.id", "Password123!", shared.ErrUnauthorized},
			{"wrong password", "budi@resepku.id", "wrongpass", shared.ErrUnauthorized},
			{"valid", "budi@resepku.id", "Password123!", nil},
		}
		for _, tc := range cases {
			t.Run(tc.name, func(t *testing.T) {
				res, err := svc.Login(ctx, tc.email, tc.password)
				if tc.wantErr != nil {
					if err != tc.wantErr {
						t.Fatalf("got err %v, want %v", err, tc.wantErr)
					}
					return
				}
				if err != nil || res.Token == "" {
					t.Fatalf("expected success, got err=%v", err)
				}
			})
		}
	})

	t.Run("ValidateSession/effects_resolve_active_and_reject_expired_or_logged_out", func(t *testing.T) {
		store := newMockAuthStore()
		svc := auth.NewService(store)
		res, _ := svc.Register(ctx, "Sari", "sari@resepku.id", "Password123!")

		if _, err := svc.ValidateSession(ctx, ""); err != shared.ErrUnauthorized {
			t.Fatalf("expected ErrUnauthorized for empty token")
		}
		u, err := svc.ValidateSession(ctx, res.Token)
		if err != nil || u.Email != "sari@resepku.id" {
			t.Fatalf("expected valid user, got %+v, err=%v", u, err)
		}

		_ = svc.Logout(ctx, res.Token)
		if _, err := svc.ValidateSession(ctx, res.Token); err != shared.ErrUnauthorized {
			t.Fatalf("expected ErrUnauthorized after logout")
		}
	})

	t.Run("UpdateUserRole/requires_valid_role_and_existing_user", func(t *testing.T) {
		svc := auth.NewService(newMockAuthStore())
		res, _ := svc.Register(ctx, "Sari", "sari@resepku.id", "Password123!")

		if _, err := svc.UpdateUserRole(ctx, res.User.ID, auth.Role("superuser")); err != shared.ErrValidation {
			t.Fatalf("expected ErrValidation for invalid role")
		}
		if _, err := svc.UpdateUserRole(ctx, uuid.New(), auth.RoleAdmin); err != shared.ErrNotFound {
			t.Fatalf("expected ErrNotFound for missing user")
		}
		updated, err := svc.UpdateUserRole(ctx, res.User.ID, auth.RoleAdmin)
		if err != nil || updated.Role != auth.RoleAdmin {
			t.Fatalf("expected admin role, got %+v, err=%v", updated, err)
		}
	})

	t.Run("ListUsers/effects_returns_all_registered_users", func(t *testing.T) {
		svc := auth.NewService(newMockAuthStore())
		_, _ = svc.Register(ctx, "Sari", "sari@resepku.id", "Password123!")
		_, _ = svc.Register(ctx, "Budi", "budi@resepku.id", "Password123!")
		users, err := svc.ListUsers(ctx)
		if err != nil || len(users) != 2 {
			t.Fatalf("expected 2 users, got %d, err=%v", len(users), err)
		}
	})

	t.Run("SetUserBlocked/revokes_sessions_and_blocks_login", func(t *testing.T) {
		svc := auth.NewService(newMockAuthStore())
		res, _ := svc.Register(ctx, "Spammer", "spam@resepku.id", "Password123!")

		blocked, err := svc.SetUserBlocked(ctx, res.User.ID, true)
		if err != nil || !blocked.IsBlocked {
			t.Fatalf("expected blocked user, got %+v, err=%v", blocked, err)
		}
		if _, err := svc.ValidateSession(ctx, res.Token); err != shared.ErrUnauthorized {
			t.Fatalf("expected ErrUnauthorized for blocked session, got %v", err)
		}
		if _, err := svc.Login(ctx, "spam@resepku.id", "Password123!"); err != shared.ErrForbidden {
			t.Fatalf("expected ErrForbidden for blocked login, got %v", err)
		}

		unblocked, err := svc.SetUserBlocked(ctx, res.User.ID, false)
		if err != nil || unblocked.IsBlocked {
			t.Fatalf("expected unblocked user, got %+v, err=%v", unblocked, err)
		}
		if _, err := svc.Login(ctx, "spam@resepku.id", "Password123!"); err != nil {
			t.Fatalf("expected login to succeed after unblock, got %v", err)
		}
	})

	t.Run("ChangeEmail_and_ChangePassword/self_management", func(t *testing.T) {
		svc := auth.NewService(newMockAuthStore())
		res, _ := svc.Register(ctx, "Raka", "raka@resepku.id", "Password123!")
		_, _ = svc.Register(ctx, "Siti", "siti@resepku.id", "Password123!")

		if _, err := svc.ChangeEmail(ctx, res.User.ID, "raka.baru@resepku.id", "WrongPass"); err != shared.ErrUnauthorized {
			t.Fatalf("expected ErrUnauthorized on wrong password, got %v", err)
		}
		if _, err := svc.ChangeEmail(ctx, res.User.ID, "siti@resepku.id", "Password123!"); err != shared.ErrConflict {
			t.Fatalf("expected ErrConflict on duplicate email, got %v", err)
		}
		updated, err := svc.ChangeEmail(ctx, res.User.ID, "raka.baru@resepku.id", "Password123!")
		if err != nil || updated.Email != "raka.baru@resepku.id" {
			t.Fatalf("expected updated email, got %+v, err=%v", updated, err)
		}

		if err := svc.ChangePassword(ctx, res.User.ID, "WrongPass", "NewPass123!"); err != shared.ErrUnauthorized {
			t.Fatalf("expected ErrUnauthorized on wrong current password, got %v", err)
		}
		if err := svc.ChangePassword(ctx, res.User.ID, "Password123!", "123"); err != shared.ErrValidation {
			t.Fatalf("expected ErrValidation on short new password, got %v", err)
		}
		if err := svc.ChangePassword(ctx, res.User.ID, "Password123!", "NewPass123!"); err != nil {
			t.Fatalf("expected password change to succeed, got %v", err)
		}
		if _, err := svc.Login(ctx, "raka.baru@resepku.id", "NewPass123!"); err != nil {
			t.Fatalf("expected login with new email & password to succeed, got %v", err)
		}
	})

	t.Run("AdminUpdateCredentials/updates_member_email_and_password", func(t *testing.T) {
		svc := auth.NewService(newMockAuthStore())
		res, _ := svc.Register(ctx, "Member", "member@resepku.id", "OldPass123!")
		newEmail := "member.updated@resepku.id"
		newPass := "ResetPass123!"

		updated, err := svc.AdminUpdateCredentials(ctx, res.User.ID, &newEmail, &newPass)
		if err != nil || updated.Email != newEmail {
			t.Fatalf("expected updated email %s, got %+v, err=%v", newEmail, updated, err)
		}
		if _, err := svc.ValidateSession(ctx, res.Token); err != shared.ErrUnauthorized {
			t.Fatalf("expected old session revoked after password reset, got %v", err)
		}
		if _, err := svc.Login(ctx, newEmail, newPass); err != nil {
			t.Fatalf("expected login with admin-updated credentials to succeed, got %v", err)
		}
	})
}
