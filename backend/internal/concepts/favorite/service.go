package favorite

import (
	"context"

	"github.com/google/uuid"

	"github.com/resepku/backend/internal/db"
)

type Store interface {
	ListFavoriteRecipeIDsByUser(ctx context.Context, userID uuid.UUID) ([]uuid.UUID, error)
	IsFavorited(ctx context.Context, arg db.IsFavoritedParams) (bool, error)
	AddFavorite(ctx context.Context, arg db.AddFavoriteParams) error
	RemoveFavorite(ctx context.Context, arg db.RemoveFavoriteParams) error
	RemoveAllFavoritesForRecipe(ctx context.Context, recipeID uuid.UUID) error
}

type Service struct {
	store Store
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

func (s *Service) ListUserFavorites(ctx context.Context, userID uuid.UUID) ([]uuid.UUID, error) {
	return s.store.ListFavoriteRecipeIDsByUser(ctx, userID)
}

// ToggleFavorite adds or removes a recipe from the user's favorites.
// Effects: returns true if favorited after toggle, false if removed.
func (s *Service) ToggleFavorite(ctx context.Context, userID, recipeID uuid.UUID) (bool, error) {
	exists, err := s.store.IsFavorited(ctx, db.IsFavoritedParams{
		UserID:   userID,
		RecipeID: recipeID,
	})
	if err != nil {
		return false, err
	}
	if exists {
		if err := s.store.RemoveFavorite(ctx, db.RemoveFavoriteParams{
			UserID:   userID,
			RecipeID: recipeID,
		}); err != nil {
			return false, err
		}
		return false, nil
	}
	if err := s.store.AddFavorite(ctx, db.AddFavoriteParams{
		UserID:   userID,
		RecipeID: recipeID,
	}); err != nil {
		return false, err
	}
	return true, nil
}

func (s *Service) RemoveFavorite(ctx context.Context, userID, recipeID uuid.UUID) error {
	return s.store.RemoveFavorite(ctx, db.RemoveFavoriteParams{
		UserID:   userID,
		RecipeID: recipeID,
	})
}

func (s *Service) RemoveAllForRecipe(ctx context.Context, recipeID uuid.UUID) error {
	return s.store.RemoveAllFavoritesForRecipe(ctx, recipeID)
}
