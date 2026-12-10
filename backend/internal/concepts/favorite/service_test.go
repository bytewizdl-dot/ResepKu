package favorite_test

import (
	"context"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/resepku/backend/internal/concepts/favorite"
	"github.com/resepku/backend/internal/db"
)

type mockFavoriteStore struct {
	pairs map[uuid.UUID]map[uuid.UUID]bool
}

func newMockFavoriteStore() *mockFavoriteStore {
	return &mockFavoriteStore{pairs: make(map[uuid.UUID]map[uuid.UUID]bool)}
}

func (m *mockFavoriteStore) ListFavoriteRecipeIDsByUser(_ context.Context, userID uuid.UUID) ([]uuid.UUID, error) {
	var out []uuid.UUID
	for rid, ok := range m.pairs[userID] {
		if ok {
			out = append(out, rid)
		}
	}
	return out, nil
}

func (m *mockFavoriteStore) ListFavoritesByUser(_ context.Context, userID uuid.UUID) ([]db.ListFavoritesByUserRow, error) {
	var out []db.ListFavoritesByUserRow
	for rid, ok := range m.pairs[userID] {
		if ok {
			out = append(out, db.ListFavoritesByUserRow{
				RecipeID:  rid,
				CreatedAt: time.Now(),
			})
		}
	}
	return out, nil
}

func (m *mockFavoriteStore) IsFavorited(_ context.Context, arg db.IsFavoritedParams) (bool, error) {
	return m.pairs[arg.UserID][arg.RecipeID], nil
}

func (m *mockFavoriteStore) AddFavorite(_ context.Context, arg db.AddFavoriteParams) error {
	if m.pairs[arg.UserID] == nil {
		m.pairs[arg.UserID] = make(map[uuid.UUID]bool)
	}
	m.pairs[arg.UserID][arg.RecipeID] = true
	return nil
}

func (m *mockFavoriteStore) RemoveFavorite(_ context.Context, arg db.RemoveFavoriteParams) error {
	if m.pairs[arg.UserID] != nil {
		delete(m.pairs[arg.UserID], arg.RecipeID)
	}
	return nil
}

func (m *mockFavoriteStore) RemoveAllFavoritesForRecipe(_ context.Context, recipeID uuid.UUID) error {
	for uid := range m.pairs {
		delete(m.pairs[uid], recipeID)
	}
	return nil
}

func TestFavoriteService(t *testing.T) {
	ctx := context.Background()
	u1 := uuid.New()
	u2 := uuid.New()
	r1 := uuid.New()
	r2 := uuid.New()

	t.Run("ToggleFavorite/effects_adds_when_absent", func(t *testing.T) {
		svc := favorite.NewService(newMockFavoriteStore())
		fav, err := svc.ToggleFavorite(ctx, u1, r1)
		if err != nil || !fav {
			t.Fatalf("expected true, got %v, err=%v", fav, err)
		}
	})

	t.Run("ToggleFavorite/effects_removes_when_present", func(t *testing.T) {
		svc := favorite.NewService(newMockFavoriteStore())
		_, _ = svc.ToggleFavorite(ctx, u1, r1)
		fav, err := svc.ToggleFavorite(ctx, u1, r1)
		if err != nil || fav {
			t.Fatalf("expected false, got %v, err=%v", fav, err)
		}
	})

	t.Run("ListUserFavorites/effects_isolated_per_user", func(t *testing.T) {
		svc := favorite.NewService(newMockFavoriteStore())
		_, _ = svc.ToggleFavorite(ctx, u1, r1)
		_, _ = svc.ToggleFavorite(ctx, u1, r2)
		_, _ = svc.ToggleFavorite(ctx, u2, r1)

		list1, _ := svc.ListUserFavorites(ctx, u1)
		list2, _ := svc.ListUserFavorites(ctx, u2)
		if len(list1) != 2 || len(list2) != 1 {
			t.Fatalf("expected 2 and 1, got %d and %d", len(list1), len(list2))
		}
	})

	t.Run("RemoveFavorite/effects_removes_single_pair", func(t *testing.T) {
		svc := favorite.NewService(newMockFavoriteStore())
		_, _ = svc.ToggleFavorite(ctx, u1, r1)
		if err := svc.RemoveFavorite(ctx, u1, r1); err != nil {
			t.Fatalf("unexpected err: %v", err)
		}
		list, _ := svc.ListUserFavorites(ctx, u1)
		if len(list) != 0 {
			t.Fatalf("expected 0 favorites, got %d", len(list))
		}
	})

	t.Run("RemoveAllForRecipe/effects_cleans_across_all_users", func(t *testing.T) {
		svc := favorite.NewService(newMockFavoriteStore())
		_, _ = svc.ToggleFavorite(ctx, u1, r1)
		_, _ = svc.ToggleFavorite(ctx, u2, r1)
		if err := svc.RemoveAllForRecipe(ctx, r1); err != nil {
			t.Fatalf("unexpected err: %v", err)
		}
		l1, _ := svc.ListUserFavorites(ctx, u1)
		l2, _ := svc.ListUserFavorites(ctx, u2)
		if len(l1) != 0 || len(l2) != 0 {
			t.Fatalf("expected all cleared, got %d and %d", len(l1), len(l2))
		}
	})

	t.Run("ToggleFavorite/requires_propagating_store_errors", func(t *testing.T) {
		errSvc := favorite.NewService(&errFavoriteStore{})
		if _, err := errSvc.ToggleFavorite(ctx, u1, r1); err == nil {
			t.Fatalf("expected error from store")
		}
	})
}

type errFavoriteStore struct{ mockFavoriteStore }

func (e *errFavoriteStore) IsFavorited(_ context.Context, _ db.IsFavoritedParams) (bool, error) {
	return false, context.DeadlineExceeded
}
