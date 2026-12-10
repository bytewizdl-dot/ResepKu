package recipe

import (
	"context"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/shared"
)

type VisibilityStatus string

const (
	VisibilityPending   VisibilityStatus = "pending"
	VisibilityPublished VisibilityStatus = "published"
	VisibilityRejected  VisibilityStatus = "rejected"
	VisibilityHidden    VisibilityStatus = "hidden"
)

type Ingredient struct {
	ID   uuid.UUID `json:"id"`
	Qty  float64   `json:"qty"`
	Unit string    `json:"unit"`
	Name string    `json:"name"`
}

type Step struct {
	ID          uuid.UUID `json:"id"`
	StepNumber  int       `json:"step_number"`
	Instruction string    `json:"instruction"`
}

type Recipe struct {
	ID               uuid.UUID        `json:"id"`
	AuthorID         uuid.UUID        `json:"author_id"`
	CategoryID       uuid.UUID        `json:"category_id"`
	Title            string           `json:"title"`
	Description      string           `json:"description"`
	Servings         int              `json:"servings"`
	CookTimeMinutes  int              `json:"cook_time_minutes"`
	ImageURL         *string          `json:"image_url,omitempty"`
	VisibilityStatus VisibilityStatus `json:"visibility_status"`
	ModerationNote   string           `json:"moderation_note"`
	CreatedAt        time.Time        `json:"created_at"`
	Ingredients      []Ingredient     `json:"ingredients"`
	Steps            []Step           `json:"steps"`
}

type IngredientInput struct {
	Qty  float64
	Unit string
	Name string
}

type StepInput struct {
	StepNumber  int
	Instruction string
}

type RecipeInput struct {
	Title           string
	Description     string
	CategoryID      uuid.UUID
	Servings        int
	CookTimeMinutes int
	ImageURL        *string
	InitialStatus   VisibilityStatus
	Ingredients     []IngredientInput
	Steps           []StepInput
}

type SearchQuery struct {
	Q             string
	CategoryID    *uuid.UUID
	MaxTime       *int
	IncludeHidden bool
	Page          int
	Limit         int
}

type Store interface {
	ListRecipesFiltered(ctx context.Context, arg db.ListRecipesFilteredParams) ([]db.Recipe, error)
	CountRecipesFiltered(ctx context.Context, arg db.CountRecipesFilteredParams) (int64, error)
	GetRecipeByID(ctx context.Context, id uuid.UUID) (db.Recipe, error)
	ListRecipesByAuthor(ctx context.Context, authorID uuid.UUID) ([]db.Recipe, error)
	CreateRecipe(ctx context.Context, arg db.CreateRecipeParams) (db.Recipe, error)
	UpdateRecipe(ctx context.Context, arg db.UpdateRecipeParams) (db.Recipe, error)
	SetRecipeVisibility(ctx context.Context, arg db.SetRecipeVisibilityParams) (db.Recipe, error)
	SetRecipeModeration(ctx context.Context, arg db.SetRecipeModerationParams) (db.Recipe, error)
	ListPendingRecipes(ctx context.Context) ([]db.Recipe, error)
	DeleteRecipe(ctx context.Context, id uuid.UUID) error
	ListIngredientsByRecipe(ctx context.Context, recipeID uuid.UUID) ([]db.RecipeIngredient, error)
	CreateIngredient(ctx context.Context, arg db.CreateIngredientParams) (db.RecipeIngredient, error)
	DeleteIngredientsByRecipe(ctx context.Context, recipeID uuid.UUID) error
	ListStepsByRecipe(ctx context.Context, recipeID uuid.UUID) ([]db.RecipeStep, error)
	CreateStep(ctx context.Context, arg db.CreateStepParams) (db.RecipeStep, error)
	DeleteStepsByRecipe(ctx context.Context, recipeID uuid.UUID) error
}

type Service struct {
	store Store
	pool  *pgxpool.Pool
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

// WithPool enables PostgreSQL transaction support for multi-table recipe mutations.
func (s *Service) WithPool(pool *pgxpool.Pool) *Service {
	s.pool = pool
	return s
}

func (s *Service) withTx(ctx context.Context, fn func(Store) error) error {
	if s.pool == nil {
		return fn(s.store)
	}
	return pgx.BeginFunc(ctx, s.pool, func(tx pgx.Tx) error {
		return fn(db.New(tx))
	})
}

func validateRecipeInput(in RecipeInput) error {
	if len(strings.TrimSpace(in.Title)) < 3 || len(strings.TrimSpace(in.Description)) < 5 {
		return shared.ErrValidation
	}
	if in.CategoryID == uuid.Nil || in.Servings <= 0 || in.CookTimeMinutes <= 0 {
		return shared.ErrValidation
	}
	if len(in.Ingredients) == 0 || len(in.Steps) == 0 {
		return shared.ErrValidation
	}
	for _, ing := range in.Ingredients {
		if ing.Qty <= 0 || strings.TrimSpace(ing.Unit) == "" || strings.TrimSpace(ing.Name) == "" {
			return shared.ErrValidation
		}
	}
	for _, st := range in.Steps {
		if strings.TrimSpace(st.Instruction) == "" {
			return shared.ErrValidation
		}
	}
	return nil
}

func (s *Service) hydrate(ctx context.Context, r db.Recipe) (Recipe, error) {
	ings, err := s.store.ListIngredientsByRecipe(ctx, r.ID)
	if err != nil {
		return Recipe{}, err
	}
	steps, err := s.store.ListStepsByRecipe(ctx, r.ID)
	if err != nil {
		return Recipe{}, err
	}

	outIngs := make([]Ingredient, 0, len(ings))
	for _, i := range ings {
		outIngs = append(outIngs, Ingredient{
			ID:   i.ID,
			Qty:  i.Qty,
			Unit: i.Unit,
			Name: i.Name,
		})
	}
	outSteps := make([]Step, 0, len(steps))
	for _, st := range steps {
		outSteps = append(outSteps, Step{
			ID:          st.ID,
			StepNumber:  int(st.StepNumber),
			Instruction: st.Instruction,
		})
	}

	var img *string
	if r.ImageUrl.Valid && r.ImageUrl.String != "" {
		v := r.ImageUrl.String
		img = &v
	}

	return Recipe{
		ID:               r.ID,
		AuthorID:         r.AuthorID,
		CategoryID:       r.CategoryID,
		Title:            r.Title,
		Description:      r.Description,
		Servings:         int(r.Servings),
		CookTimeMinutes:  int(r.CookTimeMinutes),
		ImageURL:         img,
		VisibilityStatus: VisibilityStatus(r.VisibilityStatus),
		ModerationNote:   r.ModerationNote,
		CreatedAt:        r.CreatedAt,
		Ingredients:      outIngs,
		Steps:            outSteps,
	}, nil
}

func (s *Service) SearchRecipes(ctx context.Context, q SearchQuery) ([]Recipe, int64, error) {
	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 || limit > 100 {
		limit = 6
	}
	offset := (page - 1) * limit

	var catParam pgtype.UUID
	if q.CategoryID != nil && *q.CategoryID != uuid.Nil {
		catParam = pgtype.UUID{Bytes: *q.CategoryID, Valid: true}
	}
	var maxTimeParam pgtype.Int4
	if q.MaxTime != nil && *q.MaxTime > 0 {
		maxTimeParam = pgtype.Int4{Int32: int32(*q.MaxTime), Valid: true}
	}
	var qParam pgtype.Text
	if strings.TrimSpace(q.Q) != "" {
		qParam = pgtype.Text{String: strings.TrimSpace(q.Q), Valid: true}
	}
	incHidden := pgtype.Bool{Bool: q.IncludeHidden, Valid: true}

	total, err := s.store.CountRecipesFiltered(ctx, db.CountRecipesFilteredParams{
		IncludeHidden: incHidden,
		CategoryID:    catParam,
		MaxTime:       maxTimeParam,
		Q:             qParam,
	})
	if err != nil {
		return nil, 0, err
	}

	rows, err := s.store.ListRecipesFiltered(ctx, db.ListRecipesFilteredParams{
		IncludeHidden: incHidden,
		CategoryID:    catParam,
		MaxTime:       maxTimeParam,
		Q:             qParam,
		Limit:         int32(limit),
		Offset:        int32(offset),
	})
	if err != nil {
		return nil, 0, err
	}

	out := make([]Recipe, 0, len(rows))
	for _, r := range rows {
		hr, err := s.hydrate(ctx, r)
		if err != nil {
			return nil, 0, err
		}
		out = append(out, hr)
	}
	return out, total, nil
}

func (s *Service) GetRecipe(ctx context.Context, id uuid.UUID) (Recipe, error) {
	r, err := s.store.GetRecipeByID(ctx, id)
	if err != nil {
		return Recipe{}, shared.ErrNotFound
	}
	return s.hydrate(ctx, r)
}

func (s *Service) ListByAuthor(ctx context.Context, authorID uuid.UUID) ([]Recipe, error) {
	rows, err := s.store.ListRecipesByAuthor(ctx, authorID)
	if err != nil {
		return nil, err
	}
	out := make([]Recipe, 0, len(rows))
	for _, r := range rows {
		hr, err := s.hydrate(ctx, r)
		if err != nil {
			return nil, err
		}
		out = append(out, hr)
	}
	return out, nil
}

// CreateRecipe persists a new published recipe with ingredients and steps.
// Requires: valid title/desc, servings > 0, cook_time_minutes > 0, >= 1 ingredient & step.
func (s *Service) CreateRecipe(ctx context.Context, authorID uuid.UUID, in RecipeInput) (Recipe, error) {
	if authorID == uuid.Nil {
		return Recipe{}, shared.ErrUnauthorized
	}
	if err := validateRecipeInput(in); err != nil {
		return Recipe{}, err
	}

	var img pgtype.Text
	if in.ImageURL != nil && strings.TrimSpace(*in.ImageURL) != "" {
		img = pgtype.Text{String: strings.TrimSpace(*in.ImageURL), Valid: true}
	}

	status := in.InitialStatus
	if status == "" {
		status = VisibilityPublished
	}

	var rec db.Recipe
	err := s.withTx(ctx, func(st Store) error {
		var txErr error
		rec, txErr = st.CreateRecipe(ctx, db.CreateRecipeParams{
			ID:               uuid.New(),
			AuthorID:         authorID,
			CategoryID:       in.CategoryID,
			Title:            strings.TrimSpace(in.Title),
			Description:      strings.TrimSpace(in.Description),
			Servings:         int32(in.Servings),
			CookTimeMinutes:  int32(in.CookTimeMinutes),
			ImageUrl:         img,
			VisibilityStatus: string(status),
		})
		if txErr != nil {
			return txErr
		}

		for idx, ing := range in.Ingredients {
			if _, txErr := st.CreateIngredient(ctx, db.CreateIngredientParams{
				ID:        uuid.New(),
				RecipeID:  rec.ID,
				Qty:       ing.Qty,
				Unit:      strings.TrimSpace(ing.Unit),
				Name:      strings.TrimSpace(ing.Name),
				SortOrder: int32(idx),
			}); txErr != nil {
				return txErr
			}
		}

		for idx, stp := range in.Steps {
			if _, txErr := st.CreateStep(ctx, db.CreateStepParams{
				ID:          uuid.New(),
				RecipeID:    rec.ID,
				StepNumber:  int32(idx + 1),
				Instruction: strings.TrimSpace(stp.Instruction),
			}); txErr != nil {
				return txErr
			}
		}
		return nil
	})
	if err != nil {
		return Recipe{}, err
	}

	return s.hydrate(ctx, rec)
}

func (s *Service) UpdateRecipe(ctx context.Context, id uuid.UUID, in RecipeInput) (Recipe, error) {
	if err := validateRecipeInput(in); err != nil {
		return Recipe{}, err
	}
	if _, err := s.store.GetRecipeByID(ctx, id); err != nil {
		return Recipe{}, shared.ErrNotFound
	}

	var img pgtype.Text
	if in.ImageURL != nil && strings.TrimSpace(*in.ImageURL) != "" {
		img = pgtype.Text{String: strings.TrimSpace(*in.ImageURL), Valid: true}
	}

	var rec db.Recipe
	err := s.withTx(ctx, func(st Store) error {
		var txErr error
		rec, txErr = st.UpdateRecipe(ctx, db.UpdateRecipeParams{
			ID:              id,
			CategoryID:      in.CategoryID,
			Title:           strings.TrimSpace(in.Title),
			Description:     strings.TrimSpace(in.Description),
			Servings:        int32(in.Servings),
			CookTimeMinutes: int32(in.CookTimeMinutes),
			ImageUrl:        img,
		})
		if txErr != nil {
			return txErr
		}

		if txErr := st.DeleteIngredientsByRecipe(ctx, id); txErr != nil {
			return txErr
		}
		for idx, ing := range in.Ingredients {
			if _, txErr := st.CreateIngredient(ctx, db.CreateIngredientParams{
				ID:        uuid.New(),
				RecipeID:  id,
				Qty:       ing.Qty,
				Unit:      strings.TrimSpace(ing.Unit),
				Name:      strings.TrimSpace(ing.Name),
				SortOrder: int32(idx),
			}); txErr != nil {
				return txErr
			}
		}

		if txErr := st.DeleteStepsByRecipe(ctx, id); txErr != nil {
			return txErr
		}
		for idx, stp := range in.Steps {
			if _, txErr := st.CreateStep(ctx, db.CreateStepParams{
				ID:          uuid.New(),
				RecipeID:    id,
				StepNumber:  int32(idx + 1),
				Instruction: strings.TrimSpace(stp.Instruction),
			}); txErr != nil {
				return txErr
			}
		}
		return nil
	})
	if err != nil {
		return Recipe{}, err
	}

	return s.hydrate(ctx, rec)
}

func (s *Service) DeleteRecipe(ctx context.Context, id uuid.UUID) error {
	if _, err := s.store.GetRecipeByID(ctx, id); err != nil {
		return shared.ErrNotFound
	}
	return s.store.DeleteRecipe(ctx, id)
}

func (s *Service) SetVisibility(ctx context.Context, id uuid.UUID, status VisibilityStatus) (Recipe, error) {
	if status != VisibilityPending && status != VisibilityPublished && status != VisibilityRejected && status != VisibilityHidden {
		return Recipe{}, shared.ErrValidation
	}
	rec, err := s.store.SetRecipeVisibility(ctx, db.SetRecipeVisibilityParams{
		ID:               id,
		VisibilityStatus: string(status),
	})
	if err != nil {
		return Recipe{}, shared.ErrNotFound
	}
	return s.hydrate(ctx, rec)
}

func (s *Service) SetModerationStatus(ctx context.Context, id uuid.UUID, status VisibilityStatus, note string) (Recipe, error) {
	if status != VisibilityPending && status != VisibilityPublished && status != VisibilityRejected && status != VisibilityHidden {
		return Recipe{}, shared.ErrValidation
	}
	rec, err := s.store.SetRecipeModeration(ctx, db.SetRecipeModerationParams{
		ID:               id,
		VisibilityStatus: string(status),
		ModerationNote:   strings.TrimSpace(note),
	})
	if err != nil {
		return Recipe{}, shared.ErrNotFound
	}
	return s.hydrate(ctx, rec)
}

func (s *Service) ListPendingRecipes(ctx context.Context) ([]Recipe, error) {
	rows, err := s.store.ListPendingRecipes(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]Recipe, 0, len(rows))
	for _, r := range rows {
		hr, err := s.hydrate(ctx, r)
		if err != nil {
			return nil, err
		}
		out = append(out, hr)
	}
	return out, nil
}
