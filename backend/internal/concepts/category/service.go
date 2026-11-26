package category

import (
	"context"
	"strings"

	"github.com/google/uuid"

	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/shared"
)

type Category struct {
	ID          uuid.UUID `json:"id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
}

type Store interface {
	ListCategories(ctx context.Context) ([]db.Category, error)
	GetCategoryByID(ctx context.Context, id uuid.UUID) (db.Category, error)
	GetCategoryByName(ctx context.Context, name string) (db.Category, error)
	CreateCategory(ctx context.Context, arg db.CreateCategoryParams) (db.Category, error)
	UpdateCategory(ctx context.Context, arg db.UpdateCategoryParams) (db.Category, error)
	DeleteCategory(ctx context.Context, id uuid.UUID) error
}

type Service struct {
	store Store
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

func (s *Service) ListCategories(ctx context.Context) ([]Category, error) {
	rows, err := s.store.ListCategories(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]Category, 0, len(rows))
	for _, r := range rows {
		out = append(out, Category{
			ID:          r.ID,
			Name:        r.Name,
			Description: r.Description,
		})
	}
	return out, nil
}

func (s *Service) GetCategory(ctx context.Context, id uuid.UUID) (Category, error) {
	r, err := s.store.GetCategoryByID(ctx, id)
	if err != nil {
		return Category{}, shared.ErrNotFound
	}
	return Category{
		ID:          r.ID,
		Name:        r.Name,
		Description: r.Description,
	}, nil
}

// CreateCategory creates a new category.
// Requires: non-empty unique name.
func (s *Service) CreateCategory(ctx context.Context, name, description string) (Category, error) {
	name = strings.TrimSpace(name)
	description = strings.TrimSpace(description)
	if len(name) < 2 {
		return Category{}, shared.ErrValidation
	}
	if _, err := s.store.GetCategoryByName(ctx, name); err == nil {
		return Category{}, shared.ErrConflict
	}
	r, err := s.store.CreateCategory(ctx, db.CreateCategoryParams{
		ID:          uuid.New(),
		Name:        name,
		Description: description,
	})
	if err != nil {
		return Category{}, err
	}
	return Category{
		ID:          r.ID,
		Name:        r.Name,
		Description: r.Description,
	}, nil
}

// UpdateCategory updates an existing category.
func (s *Service) UpdateCategory(ctx context.Context, id uuid.UUID, name, description string) (Category, error) {
	name = strings.TrimSpace(name)
	description = strings.TrimSpace(description)
	if len(name) < 2 {
		return Category{}, shared.ErrValidation
	}
	if _, err := s.store.GetCategoryByID(ctx, id); err != nil {
		return Category{}, shared.ErrNotFound
	}
	r, err := s.store.UpdateCategory(ctx, db.UpdateCategoryParams{
		ID:          id,
		Name:        name,
		Description: description,
	})
	if err != nil {
		return Category{}, err
	}
	return Category{
		ID:          r.ID,
		Name:        r.Name,
		Description: r.Description,
	}, nil
}

// DeleteCategory removes a category by ID.
func (s *Service) DeleteCategory(ctx context.Context, id uuid.UUID) error {
	if _, err := s.store.GetCategoryByID(ctx, id); err != nil {
		return shared.ErrNotFound
	}
	return s.store.DeleteCategory(ctx, id)
}
