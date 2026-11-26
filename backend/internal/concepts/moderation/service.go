package moderation

import (
	"context"
	"strings"
	"time"

	"github.com/google/uuid"

	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/shared"
)

type TargetType string

const (
	TargetRecipe TargetType = "recipe"
	TargetReview TargetType = "review"
)

type ReportStatus string

const (
	StatusPending        ReportStatus = "pending"
	StatusResolvedHidden ReportStatus = "resolved_hidden"
	StatusDismissed      ReportStatus = "dismissed"
)

type Action string

const (
	ActionDismiss Action = "dismiss"
	ActionHide    Action = "hide"
)

type Report struct {
	ID         uuid.UUID    `json:"id"`
	ReporterID uuid.UUID    `json:"reporter_id"`
	TargetID   uuid.UUID    `json:"target_id"`
	TargetType TargetType   `json:"target_type"`
	Reason     string       `json:"reason"`
	Status     ReportStatus `json:"status"`
	CreatedAt  time.Time    `json:"created_at"`
}

type Store interface {
	CreateReport(ctx context.Context, arg db.CreateReportParams) (db.Report, error)
	ListReports(ctx context.Context) ([]db.Report, error)
	GetReportByID(ctx context.Context, id uuid.UUID) (db.Report, error)
	UpdateReportStatus(ctx context.Context, arg db.UpdateReportStatusParams) (db.Report, error)
}

type Service struct {
	store Store
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

// SubmitReport creates a pending moderation report.
func (s *Service) SubmitReport(ctx context.Context, reporterID, targetID uuid.UUID, targetType TargetType, reason string) (Report, error) {
	reason = strings.TrimSpace(reason)
	if reporterID == uuid.Nil || targetID == uuid.Nil || len(reason) < 5 {
		return Report{}, shared.ErrValidation
	}
	if targetType != TargetRecipe && targetType != TargetReview {
		return Report{}, shared.ErrValidation
	}
	r, err := s.store.CreateReport(ctx, db.CreateReportParams{
		ID:         uuid.New(),
		ReporterID: reporterID,
		TargetID:   targetID,
		TargetType: string(targetType),
		Reason:     reason,
	})
	if err != nil {
		return Report{}, err
	}
	return Report{
		ID:         r.ID,
		ReporterID: r.ReporterID,
		TargetID:   r.TargetID,
		TargetType: TargetType(r.TargetType),
		Reason:     r.Reason,
		Status:     ReportStatus(r.Status),
		CreatedAt:  r.CreatedAt,
	}, nil
}

func (s *Service) ListReports(ctx context.Context) ([]Report, error) {
	rows, err := s.store.ListReports(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]Report, 0, len(rows))
	for _, r := range rows {
		out = append(out, Report{
			ID:         r.ID,
			ReporterID: r.ReporterID,
			TargetID:   r.TargetID,
			TargetType: TargetType(r.TargetType),
			Reason:     r.Reason,
			Status:     ReportStatus(r.Status),
			CreatedAt:  r.CreatedAt,
		})
	}
	return out, nil
}

func (s *Service) GetReport(ctx context.Context, id uuid.UUID) (Report, error) {
	r, err := s.store.GetReportByID(ctx, id)
	if err != nil {
		return Report{}, shared.ErrNotFound
	}
	return Report{
		ID:         r.ID,
		ReporterID: r.ReporterID,
		TargetID:   r.TargetID,
		TargetType: TargetType(r.TargetType),
		Reason:     r.Reason,
		Status:     ReportStatus(r.Status),
		CreatedAt:  r.CreatedAt,
	}, nil
}

// ResolveReport updates a report's status to dismissed or resolved_hidden.
func (s *Service) ResolveReport(ctx context.Context, id uuid.UUID, action Action) (Report, error) {
	if action != ActionDismiss && action != ActionHide {
		return Report{}, shared.ErrValidation
	}
	if _, err := s.store.GetReportByID(ctx, id); err != nil {
		return Report{}, shared.ErrNotFound
	}
	nextStatus := StatusDismissed
	if action == ActionHide {
		nextStatus = StatusResolvedHidden
	}
	r, err := s.store.UpdateReportStatus(ctx, db.UpdateReportStatusParams{
		ID:     id,
		Status: string(nextStatus),
	})
	if err != nil {
		return Report{}, err
	}
	return Report{
		ID:         r.ID,
		ReporterID: r.ReporterID,
		TargetID:   r.TargetID,
		TargetType: TargetType(r.TargetType),
		Reason:     r.Reason,
		Status:     ReportStatus(r.Status),
		CreatedAt:  r.CreatedAt,
	}, nil
}
