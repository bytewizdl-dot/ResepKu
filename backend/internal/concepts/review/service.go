package review

import (
	"context"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/shared"
)

type Status string

const (
	StatusVisible Status = "visible"
	StatusHidden  Status = "hidden"
)

type Review struct {
	ID        uuid.UUID `json:"id"`
	RecipeID  uuid.UUID `json:"recipe_id"`
	UserID    uuid.UUID `json:"user_id"`
	Rating    int       `json:"rating"`
	Comment   string    `json:"comment"`
	Status    Status    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
}

type RatingStats struct {
	AvgRating   float64
	ReviewCount int
}

type Store interface {
	ListReviewsByRecipe(ctx context.Context, arg db.ListReviewsByRecipeParams) ([]db.Review, error)
	GetReviewByID(ctx context.Context, id uuid.UUID) (db.Review, error)
	CreateReview(ctx context.Context, arg db.CreateReviewParams) (db.Review, error)
	DeleteReview(ctx context.Context, id uuid.UUID) error
	SetReviewStatus(ctx context.Context, arg db.SetReviewStatusParams) (db.Review, error)
	RemoveAllReviewsForRecipe(ctx context.Context, recipeID uuid.UUID) error
	GetRecipeRatingStats(ctx context.Context, recipeID uuid.UUID) (db.GetRecipeRatingStatsRow, error)
}

type Service struct {
	store Store
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

func (s *Service) ListRecipeReviews(ctx context.Context, recipeID uuid.UUID, includeHidden bool) ([]Review, error) {
	rows, err := s.store.ListReviewsByRecipe(ctx, db.ListReviewsByRecipeParams{
		RecipeID:      recipeID,
		IncludeHidden: pgtype.Bool{Bool: includeHidden, Valid: true},
	})
	if err != nil {
		return nil, err
	}
	out := make([]Review, 0, len(rows))
	for _, r := range rows {
		out = append(out, Review{
			ID:        r.ID,
			RecipeID:  r.RecipeID,
			UserID:    r.UserID,
			Rating:    int(r.Rating),
			Comment:   r.Comment,
			Status:    Status(r.Status),
			CreatedAt: r.CreatedAt,
		})
	}
	return out, nil
}

func (s *Service) GetReview(ctx context.Context, id uuid.UUID) (Review, error) {
	r, err := s.store.GetReviewByID(ctx, id)
	if err != nil {
		return Review{}, shared.ErrNotFound
	}
	return Review{
		ID:        r.ID,
		RecipeID:  r.RecipeID,
		UserID:    r.UserID,
		Rating:    int(r.Rating),
		Comment:   r.Comment,
		Status:    Status(r.Status),
		CreatedAt: r.CreatedAt,
	}, nil
}

// AddReview adds a rating (1..5) and non-empty comment for a recipe.
func (s *Service) AddReview(ctx context.Context, recipeID, userID uuid.UUID, rating int, comment string) (Review, error) {
	comment = strings.TrimSpace(comment)
	if recipeID == uuid.Nil || userID == uuid.Nil || rating < 1 || rating > 5 || len(comment) < 3 {
		return Review{}, shared.ErrValidation
	}
	r, err := s.store.CreateReview(ctx, db.CreateReviewParams{
		ID:       uuid.New(),
		RecipeID: recipeID,
		UserID:   userID,
		Rating:   int32(rating),
		Comment:  comment,
	})
	if err != nil {
		return Review{}, err
	}
	return Review{
		ID:        r.ID,
		RecipeID:  r.RecipeID,
		UserID:    r.UserID,
		Rating:    int(r.Rating),
		Comment:   r.Comment,
		Status:    Status(r.Status),
		CreatedAt: r.CreatedAt,
	}, nil
}

func (s *Service) DeleteReview(ctx context.Context, id uuid.UUID) error {
	if _, err := s.store.GetReviewByID(ctx, id); err != nil {
		return shared.ErrNotFound
	}
	return s.store.DeleteReview(ctx, id)
}

func (s *Service) SetReviewStatus(ctx context.Context, id uuid.UUID, status Status) (Review, error) {
	if status != StatusVisible && status != StatusHidden {
		return Review{}, shared.ErrValidation
	}
	r, err := s.store.SetReviewStatus(ctx, db.SetReviewStatusParams{
		ID:     id,
		Status: string(status),
	})
	if err != nil {
		return Review{}, shared.ErrNotFound
	}
	return Review{
		ID:        r.ID,
		RecipeID:  r.RecipeID,
		UserID:    r.UserID,
		Rating:    int(r.Rating),
		Comment:   r.Comment,
		Status:    Status(r.Status),
		CreatedAt: r.CreatedAt,
	}, nil
}

func (s *Service) RemoveAllForRecipe(ctx context.Context, recipeID uuid.UUID) error {
	return s.store.RemoveAllReviewsForRecipe(ctx, recipeID)
}

func (s *Service) GetRecipeRatingStats(ctx context.Context, recipeID uuid.UUID) (RatingStats, error) {
	row, err := s.store.GetRecipeRatingStats(ctx, recipeID)
	if err != nil {
		return RatingStats{}, err
	}
	return RatingStats{
		AvgRating:   row.AvgRating,
		ReviewCount: int(row.ReviewCount),
	}, nil
}
