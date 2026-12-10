package review_test

import (
	"context"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/resepku/backend/internal/concepts/review"
	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/shared"
)

type mockReviewStore struct {
	items map[uuid.UUID]db.Review
}

func newMockReviewStore() *mockReviewStore {
	return &mockReviewStore{items: make(map[uuid.UUID]db.Review)}
}

func (m *mockReviewStore) ListReviewsByRecipe(_ context.Context, arg db.ListReviewsByRecipeParams) ([]db.Review, error) {
	var out []db.Review
	for _, r := range m.items {
		if r.RecipeID != arg.RecipeID {
			continue
		}
		if !arg.IncludeHidden.Bool && r.Status != "visible" {
			continue
		}
		out = append(out, r)
	}
	return out, nil
}

func (m *mockReviewStore) GetReviewByID(_ context.Context, id uuid.UUID) (db.Review, error) {
	r, ok := m.items[id]
	if !ok {
		return db.Review{}, pgx.ErrNoRows
	}
	return r, nil
}

func (m *mockReviewStore) CreateReview(_ context.Context, arg db.CreateReviewParams) (db.Review, error) {
	for id, existing := range m.items {
		if existing.UserID == arg.UserID && existing.RecipeID == arg.RecipeID {
			existing.Rating = arg.Rating
			existing.Comment = arg.Comment
			existing.Status = "visible"
			existing.CreatedAt = time.Now()
			m.items[id] = existing
			return existing, nil
		}
	}
	r := db.Review{
		ID:        arg.ID,
		RecipeID:  arg.RecipeID,
		UserID:    arg.UserID,
		Rating:    arg.Rating,
		Comment:   arg.Comment,
		Status:    "visible",
		CreatedAt: time.Now(),
	}
	m.items[r.ID] = r
	return r, nil
}

func (m *mockReviewStore) DeleteReview(_ context.Context, id uuid.UUID) error {
	delete(m.items, id)
	return nil
}

func (m *mockReviewStore) SetReviewStatus(_ context.Context, arg db.SetReviewStatusParams) (db.Review, error) {
	r, ok := m.items[arg.ID]
	if !ok {
		return db.Review{}, pgx.ErrNoRows
	}
	r.Status = arg.Status
	m.items[arg.ID] = r
	return r, nil
}

func (m *mockReviewStore) RemoveAllReviewsForRecipe(_ context.Context, recipeID uuid.UUID) error {
	for id, r := range m.items {
		if r.RecipeID == recipeID {
			delete(m.items, id)
		}
	}
	return nil
}

func (m *mockReviewStore) GetRecipeRatingStats(_ context.Context, recipeID uuid.UUID) (db.GetRecipeRatingStatsRow, error) {
	var sum, count int
	for _, r := range m.items {
		if r.RecipeID == recipeID && r.Status == "visible" {
			sum += int(r.Rating)
			count++
		}
	}
	if count == 0 {
		return db.GetRecipeRatingStatsRow{AvgRating: 0, ReviewCount: 0}, nil
	}
	return db.GetRecipeRatingStatsRow{
		AvgRating:   float64(sum) / float64(count),
		ReviewCount: int32(count),
	}, nil
}

func TestReviewService(t *testing.T) {
	ctx := context.Background()
	recipeID := uuid.New()
	userID := uuid.New()

	t.Run("AddReview/requires_rating_between_1_and_5_and_comment", func(t *testing.T) {
		svc := review.NewService(newMockReviewStore())
		cases := []struct {
			name    string
			rating  int
			comment string
			wantErr error
		}{
			{"rating 0", 0, "Enak banget!", shared.ErrValidation},
			{"rating 6", 6, "Enak banget!", shared.ErrValidation},
			{"short comment", 5, "Ok", shared.ErrValidation},
			{"valid", 5, "Mantap banget buat anak kos!", nil},
		}
		for _, tc := range cases {
			t.Run(tc.name, func(t *testing.T) {
				rv, err := svc.AddReview(ctx, recipeID, userID, tc.rating, tc.comment)
				if tc.wantErr != nil {
					if err != tc.wantErr {
						t.Fatalf("got %v, want %v", err, tc.wantErr)
					}
					return
				}
				if err != nil || rv.Status != review.StatusVisible {
					t.Fatalf("unexpected err: %v", err)
				}
			})
		}
	})

	t.Run("SetReviewStatus/effects_excludes_hidden_from_public_list_and_stats", func(t *testing.T) {
		svc := review.NewService(newMockReviewStore())
		r1, _ := svc.AddReview(ctx, recipeID, userID, 5, "Enak banget!")
		_, _ = svc.AddReview(ctx, recipeID, uuid.New(), 3, "Lumayan enak.")

		_, _ = svc.SetReviewStatus(ctx, r1.ID, review.StatusHidden)
		visible, _ := svc.ListRecipeReviews(ctx, recipeID, false)
		if len(visible) != 1 {
			t.Fatalf("expected 1 visible review, got %d", len(visible))
		}
		stats, _ := svc.GetRecipeRatingStats(ctx, recipeID)
		if stats.ReviewCount != 1 || stats.AvgRating != 3.0 {
			t.Fatalf("expected 1 review avg 3.0, got %+v", stats)
		}
	})

	t.Run("DeleteReview/requires_existing_review", func(t *testing.T) {
		svc := review.NewService(newMockReviewStore())
		if err := svc.DeleteReview(ctx, uuid.New()); err != shared.ErrNotFound {
			t.Fatalf("expected ErrNotFound, got %v", err)
		}
		r1, _ := svc.AddReview(ctx, recipeID, userID, 4, "Sip lah!")
		if err := svc.DeleteReview(ctx, r1.ID); err != nil {
			t.Fatalf("unexpected err: %v", err)
		}
	})

	t.Run("RemoveAllForRecipe/effects_clears_all_reviews_for_recipe", func(t *testing.T) {
		svc := review.NewService(newMockReviewStore())
		_, _ = svc.AddReview(ctx, recipeID, userID, 5, "Mantap sekali!")
		_, _ = svc.AddReview(ctx, recipeID, userID, 4, "Oke punya!")
		_ = svc.RemoveAllForRecipe(ctx, recipeID)
		list, _ := svc.ListRecipeReviews(ctx, recipeID, true)
		if len(list) != 0 {
			t.Fatalf("expected 0 reviews, got %d", len(list))
		}
	})

	t.Run("GetReview/requires_existing_id", func(t *testing.T) {
		svc := review.NewService(newMockReviewStore())
		if _, err := svc.GetReview(ctx, uuid.New()); err != shared.ErrNotFound {
			t.Fatalf("expected ErrNotFound, got %v", err)
		}
	})

	t.Run("AddReview/upserts_existing_review_for_same_user_and_recipe", func(t *testing.T) {
		svc := review.NewService(newMockReviewStore())
		first, err := svc.AddReview(ctx, recipeID, userID, 2, "Kurang asin")
		if err != nil {
			t.Fatalf("unexpected err: %v", err)
		}
		second, err := svc.AddReview(ctx, recipeID, userID, 5, "Ternyata mantap setelah ditambah garam")
		if err != nil {
			t.Fatalf("unexpected err: %v", err)
		}
		if first.ID != second.ID {
			t.Fatalf("expected upsert to keep same ID %s, got %s", first.ID, second.ID)
		}
		list, _ := svc.ListRecipeReviews(ctx, recipeID, true)
		if len(list) != 1 || list[0].Rating != 5 {
			t.Fatalf("expected 1 upserted review with rating 5, got %+v", list)
		}
		stats, _ := svc.GetRecipeRatingStats(ctx, recipeID)
		if stats.ReviewCount != 1 || stats.AvgRating != 5 {
			t.Fatalf("expected count=1 avg=5, got %+v", stats)
		}
	})
}
