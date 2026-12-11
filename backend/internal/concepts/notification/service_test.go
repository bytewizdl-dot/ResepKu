package notification_test

import (
	"context"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/resepku/backend/internal/concepts/notification"
	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/shared"
)

type mockNotificationStore struct {
	items map[uuid.UUID]db.Notification
}

func newMockNotificationStore() *mockNotificationStore {
	return &mockNotificationStore{items: make(map[uuid.UUID]db.Notification)}
}

func (m *mockNotificationStore) CreateNotification(_ context.Context, arg db.CreateNotificationParams) (db.Notification, error) {
	n := db.Notification{
		ID:        arg.ID,
		UserID:    arg.UserID,
		RecipeID:  arg.RecipeID,
		Type:      arg.Type,
		Title:     arg.Title,
		Message:   arg.Message,
		IsRead:    false,
		CreatedAt: time.Now(),
	}
	m.items[n.ID] = n
	return n, nil
}

func (m *mockNotificationStore) ListNotificationsByUser(_ context.Context, userID uuid.UUID) ([]db.Notification, error) {
	var out []db.Notification
	for _, n := range m.items {
		if n.UserID == userID {
			out = append(out, n)
		}
	}
	return out, nil
}

func (m *mockNotificationStore) CountUnreadNotificationsByUser(_ context.Context, userID uuid.UUID) (int64, error) {
	var count int64
	for _, n := range m.items {
		if n.UserID == userID && !n.IsRead {
			count++
		}
	}
	return count, nil
}

func (m *mockNotificationStore) MarkNotificationRead(_ context.Context, arg db.MarkNotificationReadParams) (db.Notification, error) {
	n, ok := m.items[arg.ID]
	if !ok || n.UserID != arg.UserID {
		return db.Notification{}, pgx.ErrNoRows
	}
	n.IsRead = true
	m.items[arg.ID] = n
	return n, nil
}

func (m *mockNotificationStore) MarkAllNotificationsRead(_ context.Context, userID uuid.UUID) error {
	for id, n := range m.items {
		if n.UserID == userID {
			n.IsRead = true
			m.items[id] = n
		}
	}
	return nil
}

func TestNotificationService(t *testing.T) {
	ctx := context.Background()
	svc := notification.NewService(newMockNotificationStore())
	u1 := uuid.New()
	u2 := uuid.New()
	r1 := uuid.New()

	n1, err := svc.Notify(ctx, u1, &r1, notification.TypeRecipePending, "Menunggu Moderasi", "Resep sedang diperiksa admin.")
	if err != nil || n1.IsRead {
		t.Fatalf("expected unread notification, got %+v, err=%v", n1, err)
	}
	_, _ = svc.Notify(ctx, u1, &r1, notification.TypeRecipeApproved, "Disetujui", "Resep dipublikasikan.")
	nRepRev, err := svc.Notify(ctx, u2, &r1, notification.TypeReviewReported, "Laporan Ulasan Baru", "Ada laporan ulasan.")
	if err != nil || nRepRev.Type != notification.TypeReviewReported {
		t.Fatalf("expected review_reported notification, got %+v, err=%v", nRepRev, err)
	}
	nRepRec, err := svc.Notify(ctx, u2, &r1, notification.TypeRecipeReported, "Laporan Resep Baru", "Ada laporan resep.")
	if err != nil || nRepRec.Type != notification.TypeRecipeReported {
		t.Fatalf("expected recipe_reported notification, got %+v, err=%v", nRepRec, err)
	}
	nRev, err := svc.Notify(ctx, u1, &r1, notification.TypeRecipeReviewed, "Ulasan Baru pada Resepmu", "Budi mengulas resepmu.")
	if err != nil || nRev.Type != notification.TypeRecipeReviewed {
		t.Fatalf("expected recipe_reviewed notification, got %+v, err=%v", nRev, err)
	}
	if _, err := svc.Notify(ctx, u2, &r1, notification.Type("unknown"), "Invalid", "Harus gagal"); err != shared.ErrValidation {
		t.Fatalf("expected ErrValidation for invalid type, got %v", err)
	}

	unread, err := svc.CountUnread(ctx, u1)
	if err != nil || unread != 3 {
		t.Fatalf("expected 3 unread, got %d, err=%v", unread, err)
	}

	// Other user cannot mark u1's notification read
	if _, err := svc.MarkRead(ctx, u2, n1.ID); err != shared.ErrNotFound {
		t.Fatalf("expected ErrNotFound for wrong user, got %v", err)
	}

	read, err := svc.MarkRead(ctx, u1, n1.ID)
	if err != nil || !read.IsRead {
		t.Fatalf("expected read=true, got %+v, err=%v", read, err)
	}

	if err := svc.MarkAllRead(ctx, u1); err != nil {
		t.Fatalf("MarkAllRead failed: %v", err)
	}
	unreadAfter, _ := svc.CountUnread(ctx, u1)
	if unreadAfter != 0 {
		t.Fatalf("expected 0 unread after MarkAllRead, got %d", unreadAfter)
	}
}
