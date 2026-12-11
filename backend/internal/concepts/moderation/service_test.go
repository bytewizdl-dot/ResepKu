package moderation_test

import (
	"context"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"

	"github.com/resepku/backend/internal/concepts/moderation"
	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/shared"
)

type mockModerationStore struct {
	items map[uuid.UUID]db.Report
}

func newMockModerationStore() *mockModerationStore {
	return &mockModerationStore{items: make(map[uuid.UUID]db.Report)}
}

func (m *mockModerationStore) CreateReport(_ context.Context, arg db.CreateReportParams) (db.Report, error) {
	for _, existing := range m.items {
		if existing.ReporterID == arg.ReporterID && existing.TargetType == arg.TargetType && existing.TargetID == arg.TargetID && existing.Status == "pending" {
			return db.Report{}, &pgconn.PgError{Code: "23505", ConstraintName: "uq_reports_pending_user_target"}
		}
	}
	r := db.Report{
		ID:         arg.ID,
		ReporterID: arg.ReporterID,
		TargetID:   arg.TargetID,
		TargetType: arg.TargetType,
		Reason:     arg.Reason,
		Status:     "pending",
		CreatedAt:  time.Now(),
	}
	m.items[r.ID] = r
	return r, nil
}

func (m *mockModerationStore) ListReports(_ context.Context) ([]db.Report, error) {
	out := make([]db.Report, 0, len(m.items))
	for _, r := range m.items {
		out = append(out, r)
	}
	return out, nil
}

func (m *mockModerationStore) GetReportByID(_ context.Context, id uuid.UUID) (db.Report, error) {
	r, ok := m.items[id]
	if !ok {
		return db.Report{}, pgx.ErrNoRows
	}
	return r, nil
}

func (m *mockModerationStore) UpdateReportStatus(_ context.Context, arg db.UpdateReportStatusParams) (db.Report, error) {
	r, ok := m.items[arg.ID]
	if !ok {
		return db.Report{}, pgx.ErrNoRows
	}
	r.Status = arg.Status
	m.items[arg.ID] = r
	return r, nil
}

func (m *mockModerationStore) ResolvePendingReportsByTarget(_ context.Context, arg db.ResolvePendingReportsByTargetParams) error {
	for id, r := range m.items {
		if r.TargetType == arg.TargetType && r.TargetID == arg.TargetID && r.Status == "pending" {
			r.Status = arg.Status
			m.items[id] = r
		}
	}
	return nil
}

func TestModerationService(t *testing.T) {
	ctx := context.Background()
	reporterID := uuid.New()
	targetID := uuid.New()

	t.Run("SubmitReport/requires_valid_target_type_and_reason", func(t *testing.T) {
		svc := moderation.NewService(newMockModerationStore())
		if _, err := svc.SubmitReport(ctx, reporterID, targetID, moderation.TargetType("user"), "Spam"); err != shared.ErrValidation {
			t.Fatalf("expected ErrValidation for invalid target_type, got %v", err)
		}
		if _, err := svc.SubmitReport(ctx, reporterID, targetID, moderation.TargetRecipe, "abc"); err != shared.ErrValidation {
			t.Fatalf("expected ErrValidation for short reason, got %v", err)
		}
		rep, err := svc.SubmitReport(ctx, reporterID, targetID, moderation.TargetRecipe, "Mengandung informasi keliru.")
		if err != nil || rep.Status != moderation.StatusPending {
			t.Fatalf("expected pending report, got %+v, err=%v", rep, err)
		}
	})

	t.Run("ResolveReport/effects_dismiss_sets_dismissed", func(t *testing.T) {
		svc := moderation.NewService(newMockModerationStore())
		rep, _ := svc.SubmitReport(ctx, reporterID, targetID, moderation.TargetRecipe, "Spam berat.")
		res, err := svc.ResolveReport(ctx, rep.ID, moderation.ActionDismiss)
		if err != nil || res.Status != moderation.StatusDismissed {
			t.Fatalf("expected dismissed, got %+v, err=%v", res, err)
		}
	})

	t.Run("ResolveReport/effects_hide_sets_resolved_hidden", func(t *testing.T) {
		svc := moderation.NewService(newMockModerationStore())
		rep, _ := svc.SubmitReport(ctx, reporterID, targetID, moderation.TargetReview, "Komentar kasar.")
		res, err := svc.ResolveReport(ctx, rep.ID, moderation.ActionHide)
		if err != nil || res.Status != moderation.StatusResolvedHidden {
			t.Fatalf("expected resolved_hidden, got %+v, err=%v", res, err)
		}
	})

	t.Run("ResolveReport/requires_valid_action_and_existing_report", func(t *testing.T) {
		svc := moderation.NewService(newMockModerationStore())
		if _, err := svc.ResolveReport(ctx, uuid.New(), moderation.Action("ban")); err != shared.ErrValidation {
			t.Fatalf("expected ErrValidation, got %v", err)
		}
		if _, err := svc.ResolveReport(ctx, uuid.New(), moderation.ActionDismiss); err != shared.ErrNotFound {
			t.Fatalf("expected ErrNotFound, got %v", err)
		}
	})

	t.Run("ListReports/effects_returns_all_reports", func(t *testing.T) {
		svc := moderation.NewService(newMockModerationStore())
		_, _ = svc.SubmitReport(ctx, reporterID, targetID, moderation.TargetRecipe, "Laporan satu.")
		_, _ = svc.SubmitReport(ctx, reporterID, targetID, moderation.TargetReview, "Laporan dua.")
		list, err := svc.ListReports(ctx)
		if err != nil || len(list) != 2 {
			t.Fatalf("expected 2 reports, got %d, err=%v", len(list), err)
		}
	})

	t.Run("GetReport/requires_existing_id", func(t *testing.T) {
		svc := moderation.NewService(newMockModerationStore())
		if _, err := svc.GetReport(ctx, uuid.New()); err != shared.ErrNotFound {
			t.Fatalf("expected ErrNotFound, got %v", err)
		}
		rep, _ := svc.SubmitReport(ctx, reporterID, targetID, moderation.TargetRecipe, "Cek detail laporan.")
		got, err := svc.GetReport(ctx, rep.ID)
		if err != nil || got.ID != rep.ID {
			t.Fatalf("expected report %v, got %v (%v)", rep.ID, got.ID, err)
		}
	})
}
