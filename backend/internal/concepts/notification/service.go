package notification

import (
	"context"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/shared"
)

type Type string

const (
	TypeRecipePending  Type = "recipe_pending"
	TypeRecipeApproved Type = "recipe_approved"
	TypeRecipeRejected Type = "recipe_rejected"
	TypeReviewReported Type = "review_reported"
	TypeRecipeReported Type = "recipe_reported"
	TypeRecipeReviewed Type = "recipe_reviewed"
)

type Notification struct {
	ID        uuid.UUID  `json:"id"`
	UserID    uuid.UUID  `json:"user_id"`
	RecipeID  *uuid.UUID `json:"recipe_id,omitempty"`
	Type      Type       `json:"type"`
	Title     string     `json:"title"`
	Message   string     `json:"message"`
	IsRead    bool       `json:"is_read"`
	CreatedAt time.Time  `json:"created_at"`
}

type Store interface {
	CreateNotification(ctx context.Context, arg db.CreateNotificationParams) (db.Notification, error)
	ListNotificationsByUser(ctx context.Context, userID uuid.UUID) ([]db.Notification, error)
	CountUnreadNotificationsByUser(ctx context.Context, userID uuid.UUID) (int64, error)
	MarkNotificationRead(ctx context.Context, arg db.MarkNotificationReadParams) (db.Notification, error)
	MarkAllNotificationsRead(ctx context.Context, userID uuid.UUID) error
}

type Service struct {
	store Store
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

func toNotification(n db.Notification) Notification {
	var recipeID *uuid.UUID
	if n.RecipeID.Valid {
		id := uuid.UUID(n.RecipeID.Bytes)
		recipeID = &id
	}
	return Notification{
		ID:        n.ID,
		UserID:    n.UserID,
		RecipeID:  recipeID,
		Type:      Type(n.Type),
		Title:     n.Title,
		Message:   n.Message,
		IsRead:    n.IsRead,
		CreatedAt: n.CreatedAt,
	}
}

func (s *Service) Notify(ctx context.Context, userID uuid.UUID, recipeID *uuid.UUID, notifType Type, title, message string) (Notification, error) {
	title = strings.TrimSpace(title)
	message = strings.TrimSpace(message)
	if userID == uuid.Nil || title == "" || message == "" {
		return Notification{}, shared.ErrValidation
	}
	switch notifType {
	case TypeRecipePending, TypeRecipeApproved, TypeRecipeRejected, TypeReviewReported, TypeRecipeReported, TypeRecipeReviewed:
	default:
		return Notification{}, shared.ErrValidation
	}

	var rid pgtype.UUID
	if recipeID != nil && *recipeID != uuid.Nil {
		rid = pgtype.UUID{Bytes: *recipeID, Valid: true}
	}

	row, err := s.store.CreateNotification(ctx, db.CreateNotificationParams{
		ID:       uuid.New(),
		UserID:   userID,
		RecipeID: rid,
		Type:     string(notifType),
		Title:    title,
		Message:  message,
	})
	if err != nil {
		return Notification{}, err
	}
	return toNotification(row), nil
}

func (s *Service) ListForUser(ctx context.Context, userID uuid.UUID) ([]Notification, error) {
	rows, err := s.store.ListNotificationsByUser(ctx, userID)
	if err != nil {
		return nil, err
	}
	out := make([]Notification, 0, len(rows))
	for _, r := range rows {
		out = append(out, toNotification(r))
	}
	return out, nil
}

func (s *Service) CountUnread(ctx context.Context, userID uuid.UUID) (int64, error) {
	return s.store.CountUnreadNotificationsByUser(ctx, userID)
}

func (s *Service) MarkRead(ctx context.Context, userID, notifID uuid.UUID) (Notification, error) {
	row, err := s.store.MarkNotificationRead(ctx, db.MarkNotificationReadParams{
		ID:     notifID,
		UserID: userID,
	})
	if err != nil {
		return Notification{}, shared.ErrNotFound
	}
	return toNotification(row), nil
}

func (s *Service) MarkAllRead(ctx context.Context, userID uuid.UUID) error {
	return s.store.MarkAllNotificationsRead(ctx, userID)
}
