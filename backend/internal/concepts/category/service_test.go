package category_test

import (
	"context"
	"testing"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/resepku/backend/internal/concepts/category"
	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/shared"
)

type mockCategoryStore struct {
	items map[uuid.UUID]db.Category
}

func newMockCategoryStore() *mockCategoryStore {
	return &mockCategoryStore{items: make(map[uuid.UUID]db.Category)}
}

func (m *mockCategoryStore) ListCategories(_ context.Context) ([]db.Category, error) {
	out := make([]db.Category, 0, len(m.items))
	for _, c := range m.items {
		out = append(out, c)
	}
	return out, nil
}

func (m *mockCategoryStore) GetCategoryByID(_ context.Context, id uuid.UUID) (db.Category, error) {
	c, ok := m.items[id]
	if !ok {
		return db.Category{}, pgx.ErrNoRows
	}
	return c, nil
}

func (m *mockCategoryStore) GetCategoryByName(_ context.Context, name string) (db.Category, error) {
	for _, c := range m.items {
		if c.Name == name {
			return c, nil
		}
	}
	return db.Category{}, pgx.ErrNoRows
}

func (m *mockCategoryStore) CreateCategory(_ context.Context, arg db.CreateCategoryParams) (db.Category, error) {
	c := db.Category(arg)
	m.items[c.ID] = c
	return c, nil
}

func (m *mockCategoryStore) UpdateCategory(_ context.Context, arg db.UpdateCategoryParams) (db.Category, error) {
	c := db.Category(arg)
	m.items[c.ID] = c
	return c, nil
}

func (m *mockCategoryStore) DeleteCategory(_ context.Context, id uuid.UUID) error {
	delete(m.items, id)
	return nil
}

func TestCategoryService(t *testing.T) {
	ctx := context.Background()

	t.Run("CreateCategory/requires_valid_unique_name", func(t *testing.T) {
		svc := category.NewService(newMockCategoryStore())
		if _, err := svc.CreateCategory(ctx, "A", "desc"); err != shared.ErrValidation {
			t.Fatalf("expected ErrValidation, got %v", err)
		}
		cat, err := svc.CreateCategory(ctx, "Menu Anak Kos", "Hemat")
		if err != nil || cat.Name != "Menu Anak Kos" {
			t.Fatalf("unexpected err: %v", err)
		}
		if _, err := svc.CreateCategory(ctx, "Menu Anak Kos", "Dup"); err != shared.ErrConflict {
			t.Fatalf("expected ErrConflict, got %v", err)
		}
	})

	t.Run("GetCategory/requires_existing_id", func(t *testing.T) {
		svc := category.NewService(newMockCategoryStore())
		if _, err := svc.GetCategory(ctx, uuid.New()); err != shared.ErrNotFound {
			t.Fatalf("expected ErrNotFound, got %v", err)
		}
		created, _ := svc.CreateCategory(ctx, "Sarapan", "Pagi")
		got, err := svc.GetCategory(ctx, created.ID)
		if err != nil || got.ID != created.ID {
			t.Fatalf("expected category %v, got %v (err=%v)", created.ID, got.ID, err)
		}
	})

	t.Run("UpdateCategory/effects_updates_name_and_description", func(t *testing.T) {
		svc := category.NewService(newMockCategoryStore())
		if _, err := svc.UpdateCategory(ctx, uuid.New(), "Valid", "Desc"); err != shared.ErrNotFound {
			t.Fatalf("expected ErrNotFound, got %v", err)
		}
		created, _ := svc.CreateCategory(ctx, "Lama", "Desc lama")
		if _, err := svc.UpdateCategory(ctx, created.ID, "X", "Desc"); err != shared.ErrValidation {
			t.Fatalf("expected ErrValidation, got %v", err)
		}
		updated, err := svc.UpdateCategory(ctx, created.ID, "Baru", "Desc baru")
		if err != nil || updated.Name != "Baru" {
			t.Fatalf("expected updated name, got %+v, err=%v", updated, err)
		}
	})

	t.Run("DeleteCategory/effects_removes_category", func(t *testing.T) {
		svc := category.NewService(newMockCategoryStore())
		if err := svc.DeleteCategory(ctx, uuid.New()); err != shared.ErrNotFound {
			t.Fatalf("expected ErrNotFound, got %v", err)
		}
		created, _ := svc.CreateCategory(ctx, "Temp", "Desc")
		if err := svc.DeleteCategory(ctx, created.ID); err != nil {
			t.Fatalf("unexpected err: %v", err)
		}
		if _, err := svc.GetCategory(ctx, created.ID); err != shared.ErrNotFound {
			t.Fatalf("expected ErrNotFound after delete")
		}
	})

	t.Run("ListCategories/effects_returns_all_categories", func(t *testing.T) {
		svc := category.NewService(newMockCategoryStore())
		_, _ = svc.CreateCategory(ctx, "Satu", "1")
		_, _ = svc.CreateCategory(ctx, "Dua", "2")
		list, err := svc.ListCategories(ctx)
		if err != nil || len(list) != 2 {
			t.Fatalf("expected 2 categories, got %d, err=%v", len(list), err)
		}
	})
}
