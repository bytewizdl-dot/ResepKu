package recipe_test

import (
	"context"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/resepku/backend/internal/concepts/recipe"
	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/shared"
)

type mockRecipeStore struct {
	recipes     map[uuid.UUID]db.Recipe
	ingredients map[uuid.UUID][]db.RecipeIngredient
	steps       map[uuid.UUID][]db.RecipeStep
}

func newMockRecipeStore() *mockRecipeStore {
	return &mockRecipeStore{
		recipes:     make(map[uuid.UUID]db.Recipe),
		ingredients: make(map[uuid.UUID][]db.RecipeIngredient),
		steps:       make(map[uuid.UUID][]db.RecipeStep),
	}
}

func (m *mockRecipeStore) filter(includeHidden bool, catID *uuid.UUID, maxTime *int32, q string) []db.Recipe {
	var out []db.Recipe
	for _, r := range m.recipes {
		if !includeHidden && r.VisibilityStatus != "published" {
			continue
		}
		if catID != nil && r.CategoryID != *catID {
			continue
		}
		if maxTime != nil && r.CookTimeMinutes > *maxTime {
			continue
		}
		if q != "" {
			hay := strings.ToLower(r.Title + " " + r.Description)
			if !strings.Contains(hay, strings.ToLower(q)) {
				continue
			}
		}
		out = append(out, r)
	}
	return out
}

func (m *mockRecipeStore) ListRecipesFiltered(_ context.Context, arg db.ListRecipesFilteredParams) ([]db.Recipe, error) {
	var catID *uuid.UUID
	if arg.CategoryID.Valid {
		id := uuid.UUID(arg.CategoryID.Bytes)
		catID = &id
	}
	var maxT *int32
	if arg.MaxTime.Valid {
		maxT = &arg.MaxTime.Int32
	}
	all := m.filter(arg.IncludeHidden.Bool, catID, maxT, arg.Q.String)
	start := int(arg.Offset)
	if start >= len(all) {
		return nil, nil
	}
	end := start + int(arg.Limit)
	if end > len(all) {
		end = len(all)
	}
	return all[start:end], nil
}

func (m *mockRecipeStore) CountRecipesFiltered(_ context.Context, arg db.CountRecipesFilteredParams) (int64, error) {
	var catID *uuid.UUID
	if arg.CategoryID.Valid {
		id := uuid.UUID(arg.CategoryID.Bytes)
		catID = &id
	}
	var maxT *int32
	if arg.MaxTime.Valid {
		maxT = &arg.MaxTime.Int32
	}
	return int64(len(m.filter(arg.IncludeHidden.Bool, catID, maxT, arg.Q.String))), nil
}

func (m *mockRecipeStore) GetRecipeByID(_ context.Context, id uuid.UUID) (db.Recipe, error) {
	r, ok := m.recipes[id]
	if !ok {
		return db.Recipe{}, pgx.ErrNoRows
	}
	return r, nil
}

func (m *mockRecipeStore) ListRecipesByAuthor(_ context.Context, authorID uuid.UUID) ([]db.Recipe, error) {
	var out []db.Recipe
	for _, r := range m.recipes {
		if r.AuthorID == authorID {
			out = append(out, r)
		}
	}
	return out, nil
}

func (m *mockRecipeStore) CreateRecipe(_ context.Context, arg db.CreateRecipeParams) (db.Recipe, error) {
	r := db.Recipe{
		ID:               arg.ID,
		AuthorID:         arg.AuthorID,
		CategoryID:       arg.CategoryID,
		Title:            arg.Title,
		Description:      arg.Description,
		Servings:         arg.Servings,
		CookTimeMinutes:  arg.CookTimeMinutes,
		ImageUrl:         arg.ImageUrl,
		VisibilityStatus: arg.VisibilityStatus,
		CreatedAt:        time.Now(),
	}
	m.recipes[r.ID] = r
	return r, nil
}

func (m *mockRecipeStore) UpdateRecipe(_ context.Context, arg db.UpdateRecipeParams) (db.Recipe, error) {
	r := m.recipes[arg.ID]
	r.CategoryID = arg.CategoryID
	r.Title = arg.Title
	r.Description = arg.Description
	r.Servings = arg.Servings
	r.CookTimeMinutes = arg.CookTimeMinutes
	r.ImageUrl = arg.ImageUrl
	m.recipes[arg.ID] = r
	return r, nil
}

func (m *mockRecipeStore) SetRecipeVisibility(_ context.Context, arg db.SetRecipeVisibilityParams) (db.Recipe, error) {
	r, ok := m.recipes[arg.ID]
	if !ok {
		return db.Recipe{}, pgx.ErrNoRows
	}
	r.VisibilityStatus = arg.VisibilityStatus
	m.recipes[arg.ID] = r
	return r, nil
}

func (m *mockRecipeStore) SetRecipeModeration(_ context.Context, arg db.SetRecipeModerationParams) (db.Recipe, error) {
	r, ok := m.recipes[arg.ID]
	if !ok {
		return db.Recipe{}, pgx.ErrNoRows
	}
	r.VisibilityStatus = arg.VisibilityStatus
	r.ModerationNote = arg.ModerationNote
	m.recipes[arg.ID] = r
	return r, nil
}

func (m *mockRecipeStore) ListPendingRecipes(_ context.Context) ([]db.Recipe, error) {
	var out []db.Recipe
	for _, r := range m.recipes {
		if r.VisibilityStatus == "pending" {
			out = append(out, r)
		}
	}
	return out, nil
}

func (m *mockRecipeStore) DeleteRecipe(_ context.Context, id uuid.UUID) error {
	delete(m.recipes, id)
	delete(m.ingredients, id)
	delete(m.steps, id)
	return nil
}

func (m *mockRecipeStore) ListIngredientsByRecipe(_ context.Context, recipeID uuid.UUID) ([]db.RecipeIngredient, error) {
	return m.ingredients[recipeID], nil
}

func (m *mockRecipeStore) CreateIngredient(_ context.Context, arg db.CreateIngredientParams) (db.RecipeIngredient, error) {
	i := db.RecipeIngredient(arg)
	m.ingredients[arg.RecipeID] = append(m.ingredients[arg.RecipeID], i)
	return i, nil
}

func (m *mockRecipeStore) DeleteIngredientsByRecipe(_ context.Context, recipeID uuid.UUID) error {
	delete(m.ingredients, recipeID)
	return nil
}

func (m *mockRecipeStore) ListStepsByRecipe(_ context.Context, recipeID uuid.UUID) ([]db.RecipeStep, error) {
	return m.steps[recipeID], nil
}

func (m *mockRecipeStore) CreateStep(_ context.Context, arg db.CreateStepParams) (db.RecipeStep, error) {
	s := db.RecipeStep(arg)
	m.steps[arg.RecipeID] = append(m.steps[arg.RecipeID], s)
	return s, nil
}

func (m *mockRecipeStore) DeleteStepsByRecipe(_ context.Context, recipeID uuid.UUID) error {
	delete(m.steps, recipeID)
	return nil
}

func validInput(catID uuid.UUID) recipe.RecipeInput {
	return recipe.RecipeInput{
		Title:           "Tumis Kangkung Terasi",
		Description:     "Tumisan cepat anak kos 10 menit.",
		CategoryID:      catID,
		Servings:        2,
		CookTimeMinutes: 10,
		Ingredients:     []recipe.IngredientInput{{Qty: 1, Unit: "ikat", Name: "kangkung"}},
		Steps:           []recipe.StepInput{{StepNumber: 1, Instruction: "Tumis sampai layu."}},
	}
}

func TestRecipeService(t *testing.T) {
	ctx := context.Background()
	authorID := uuid.New()
	catID := uuid.New()

	t.Run("CreateRecipe/requires_positive_servings_and_cook_time", func(t *testing.T) {
		svc := recipe.NewService(newMockRecipeStore())
		in := validInput(catID)
		in.Servings = 0
		if _, err := svc.CreateRecipe(ctx, authorID, in); err != shared.ErrValidation {
			t.Fatalf("expected ErrValidation for servings=0, got %v", err)
		}
		in = validInput(catID)
		in.CookTimeMinutes = -5
		if _, err := svc.CreateRecipe(ctx, authorID, in); err != shared.ErrValidation {
			t.Fatalf("expected ErrValidation for cook_time=-5, got %v", err)
		}
		in = validInput(catID)
		in.Ingredients = nil
		if _, err := svc.CreateRecipe(ctx, authorID, in); err != shared.ErrValidation {
			t.Fatalf("expected ErrValidation for empty ingredients, got %v", err)
		}
		created, err := svc.CreateRecipe(ctx, authorID, validInput(catID))
		if err != nil || created.VisibilityStatus != recipe.VisibilityPublished {
			t.Fatalf("expected published recipe, got %+v, err=%v", created, err)
		}
	})

	t.Run("UpdateRecipe/effects_replaces_ingredients_and_steps", func(t *testing.T) {
		svc := recipe.NewService(newMockRecipeStore())
		created, _ := svc.CreateRecipe(ctx, authorID, validInput(catID))
		upd := validInput(catID)
		upd.Title = "Tumis Kangkung Spesial"
		upd.Ingredients = []recipe.IngredientInput{
			{Qty: 2, Unit: "ikat", Name: "kangkung"},
			{Qty: 3, Unit: "siung", Name: "bawang putih"},
		}
		got, err := svc.UpdateRecipe(ctx, created.ID, upd)
		if err != nil || got.Title != upd.Title || len(got.Ingredients) != 2 {
			t.Fatalf("unexpected update result: %+v, err=%v", got, err)
		}
	})

	t.Run("SearchRecipes/effects_filters_by_query_time_and_hides_hidden", func(t *testing.T) {
		svc := recipe.NewService(newMockRecipeStore())
		r1, _ := svc.CreateRecipe(ctx, authorID, validInput(catID))
		in2 := validInput(catID)
		in2.Title = "Pepes Ayam Lama"
		in2.CookTimeMinutes = 45
		r2, _ := svc.CreateRecipe(ctx, authorID, in2)
		_, _ = svc.SetVisibility(ctx, r2.ID, recipe.VisibilityHidden)

		maxT := 15
		list, total, err := svc.SearchRecipes(ctx, recipe.SearchQuery{
			Q:       "Kangkung",
			MaxTime: &maxT,
			Page:    1,
			Limit:   6,
		})
		if err != nil || total != 1 || len(list) != 1 || list[0].ID != r1.ID {
			t.Fatalf("expected 1 recipe, got %d (total=%d), err=%v", len(list), total, err)
		}
	})

	t.Run("SetVisibility/requires_valid_status", func(t *testing.T) {
		svc := recipe.NewService(newMockRecipeStore())
		r1, _ := svc.CreateRecipe(ctx, authorID, validInput(catID))
		if _, err := svc.SetVisibility(ctx, r1.ID, recipe.VisibilityStatus("deleted")); err != shared.ErrValidation {
			t.Fatalf("expected ErrValidation, got %v", err)
		}
		updated, err := svc.SetVisibility(ctx, r1.ID, recipe.VisibilityHidden)
		if err != nil || updated.VisibilityStatus != recipe.VisibilityHidden {
			t.Fatalf("expected hidden, got %+v, err=%v", updated, err)
		}
	})

	t.Run("DeleteRecipe/effects_removes_recipe", func(t *testing.T) {
		svc := recipe.NewService(newMockRecipeStore())
		if err := svc.DeleteRecipe(ctx, uuid.New()); err != shared.ErrNotFound {
			t.Fatalf("expected ErrNotFound, got %v", err)
		}
		r1, _ := svc.CreateRecipe(ctx, authorID, validInput(catID))
		if err := svc.DeleteRecipe(ctx, r1.ID); err != nil {
			t.Fatalf("unexpected err: %v", err)
		}
		if _, err := svc.GetRecipe(ctx, r1.ID); err != shared.ErrNotFound {
			t.Fatalf("expected ErrNotFound after delete")
		}
	})

	t.Run("ListByAuthor_and_filters/effects_return_author_and_category_matches", func(t *testing.T) {
		svc := recipe.NewService(newMockRecipeStore())
		img := "/images/tumis-kangkung.jpg"
		in := validInput(catID)
		in.ImageURL = &img
		r1, _ := svc.CreateRecipe(ctx, authorID, in)
		if r1.ImageURL == nil || *r1.ImageURL != img {
			t.Fatalf("expected image url %s, got %v", img, r1.ImageURL)
		}

		mine, err := svc.ListByAuthor(ctx, authorID)
		if err != nil || len(mine) != 1 {
			t.Fatalf("expected 1 author recipe, got %d (%v)", len(mine), err)
		}

		list, total, err := svc.SearchRecipes(ctx, recipe.SearchQuery{
			CategoryID: &catID,
			Page:       0,
			Limit:      0,
		})
		if err != nil || total != 1 || len(list) != 1 {
			t.Fatalf("expected category match, got len=%d total=%d err=%v", len(list), total, err)
		}

		if _, err := svc.UpdateRecipe(ctx, uuid.New(), in); err != shared.ErrNotFound {
			t.Fatalf("expected ErrNotFound on update missing")
		}
		bad := in
		bad.Steps = nil
		if _, err := svc.UpdateRecipe(ctx, r1.ID, bad); err != shared.ErrValidation {
			t.Fatalf("expected ErrValidation on empty steps")
		}
		if _, err := svc.CreateRecipe(ctx, uuid.Nil, in); err != shared.ErrUnauthorized {
			t.Fatalf("expected ErrUnauthorized for nil author")
		}
	})
}
