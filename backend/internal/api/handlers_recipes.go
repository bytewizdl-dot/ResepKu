package api

import (
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"

	"github.com/resepku/backend/internal/concepts/recipe"
	"github.com/resepku/backend/internal/shared"
)

type categoryRequest struct {
	Name        string `json:"name" validate:"required,min=2,max=100"`
	Description string `json:"description" validate:"max=500"`
}

type ingredientRequest struct {
	Qty  float64 `json:"qty" validate:"required,gt=0"`
	Unit string  `json:"unit" validate:"required,min=1,max=50"`
	Name string  `json:"name" validate:"required,min=1,max=200"`
}

type stepRequest struct {
	StepNumber  int    `json:"step_number" validate:"gte=0"`
	Instruction string `json:"instruction" validate:"required,min=1,max=2000"`
}

type recipeRequest struct {
	Title           string              `json:"title" validate:"required,min=3,max=200"`
	Description     string              `json:"description" validate:"required,min=5,max=2000"`
	CategoryID      string              `json:"category_id" validate:"required,uuid"`
	Servings        int                 `json:"servings" validate:"required,gt=0"`
	CookTimeMinutes int                 `json:"cook_time_minutes" validate:"required,gt=0"`
	ImageURL        *string             `json:"image_url" validate:"omitempty,max=1000"`
	Ingredients     []ingredientRequest `json:"ingredients" validate:"required,min=1,dive"`
	Steps           []stepRequest       `json:"steps" validate:"required,min=1,dive"`
}

type visibilityRequest struct {
	VisibilityStatus string `json:"visibility_status" validate:"required,oneof=pending published rejected hidden"`
}

type moderateRecipeRequest struct {
	Decision string `json:"decision" validate:"required,oneof=approve reject"`
	Note     string `json:"note" validate:"max=500"`
}

func (s *Server) handleListCategories(w http.ResponseWriter, r *http.Request) {
	cats, err := s.coord.Category.ListCategories(r.Context())
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, cats)
}

func (s *Server) handleCreateCategory(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	if u == nil {
		writeError(w, shared.ErrUnauthorized)
		return
	}
	var req categoryRequest
	if err := decodeAndValidate(r, &req); err != nil {
		writeError(w, err)
		return
	}
	cat, err := s.coord.CreateCategory(r.Context(), u, req.Name, req.Description)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, cat)
}

func (s *Server) handleUpdateCategory(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	if u == nil {
		writeError(w, shared.ErrUnauthorized)
		return
	}
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	var req categoryRequest
	if err := decodeAndValidate(r, &req); err != nil {
		writeError(w, err)
		return
	}
	cat, err := s.coord.UpdateCategory(r.Context(), u, id, req.Name, req.Description)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, cat)
}

func (s *Server) handleDeleteCategory(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	if err := s.coord.DeleteCategory(r.Context(), u, id); err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"deleted": true})
}

func (s *Server) handleSearchRecipes(w http.ResponseWriter, r *http.Request) {
	qp := r.URL.Query()
	query := recipe.SearchQuery{
		Q:     qp.Get("q"),
		Page:  1,
		Limit: 6,
	}
	if catStr := qp.Get("category"); catStr != "" && catStr != "all" {
		if id, err := uuid.Parse(catStr); err == nil {
			query.CategoryID = &id
		}
	}
	if maxTimeStr := qp.Get("max_time"); maxTimeStr != "" {
		if mt, err := strconv.Atoi(maxTimeStr); err == nil && mt > 0 {
			query.MaxTime = &mt
		}
	}
	if pageStr := qp.Get("page"); pageStr != "" {
		if p, err := strconv.Atoi(pageStr); err == nil && p > 0 {
			query.Page = p
		}
	}
	if limitStr := qp.Get("limit"); limitStr != "" {
		if l, err := strconv.Atoi(limitStr); err == nil && l > 0 {
			query.Limit = l
		}
	}

	recs, total, err := s.coord.SearchRecipes(r.Context(), query)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSONMeta(w, http.StatusOK, recs, PaginationMeta{
		Page:  query.Page,
		Limit: query.Limit,
		Total: total,
	})
}

func (s *Server) handleAdminListRecipes(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	qp := r.URL.Query()
	query := recipe.SearchQuery{
		Q:     qp.Get("q"),
		Page:  1,
		Limit: 20,
	}
	if pageStr := qp.Get("page"); pageStr != "" {
		if p, err := strconv.Atoi(pageStr); err == nil && p > 0 {
			query.Page = p
		}
	}
	if limitStr := qp.Get("limit"); limitStr != "" {
		if l, err := strconv.Atoi(limitStr); err == nil && l > 0 {
			query.Limit = l
		}
	}
	recs, total, err := s.coord.ListAllRecipesForAdmin(r.Context(), u, query)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSONMeta(w, http.StatusOK, recs, PaginationMeta{
		Page:  query.Page,
		Limit: query.Limit,
		Total: total,
	})
}

func (s *Server) handleGetRecipe(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	rec, err := s.coord.GetRecipeDetail(r.Context(), u, id)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, rec)
}

func (s *Server) handleListMyRecipes(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	recs, err := s.coord.ListMyRecipes(r.Context(), u)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, recs)
}

func toRecipeInput(req recipeRequest, catID uuid.UUID) recipe.RecipeInput {
	ings := make([]recipe.IngredientInput, 0, len(req.Ingredients))
	for _, i := range req.Ingredients {
		ings = append(ings, recipe.IngredientInput{
			Qty:  i.Qty,
			Unit: i.Unit,
			Name: i.Name,
		})
	}
	steps := make([]recipe.StepInput, 0, len(req.Steps))
	for idx, st := range req.Steps {
		num := st.StepNumber
		if num <= 0 {
			num = idx + 1
		}
		steps = append(steps, recipe.StepInput{
			StepNumber:  num,
			Instruction: st.Instruction,
		})
	}
	return recipe.RecipeInput{
		Title:           req.Title,
		Description:     req.Description,
		CategoryID:      catID,
		Servings:        req.Servings,
		CookTimeMinutes: req.CookTimeMinutes,
		ImageURL:        req.ImageURL,
		Ingredients:     ings,
		Steps:           steps,
	}
}

func (s *Server) handleCreateRecipe(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	if u == nil {
		writeError(w, shared.ErrUnauthorized)
		return
	}
	var req recipeRequest
	if err := decodeAndValidate(r, &req); err != nil {
		writeError(w, err)
		return
	}
	catID, err := uuid.Parse(req.CategoryID)
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	created, err := s.coord.CreateRecipe(r.Context(), u, toRecipeInput(req, catID))
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (s *Server) handleUpdateRecipe(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	if u == nil {
		writeError(w, shared.ErrUnauthorized)
		return
	}
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	var req recipeRequest
	if err := decodeAndValidate(r, &req); err != nil {
		writeError(w, err)
		return
	}
	catID, err := uuid.Parse(req.CategoryID)
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	updated, err := s.coord.UpdateRecipe(r.Context(), u, id, toRecipeInput(req, catID))
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (s *Server) handleDeleteRecipe(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	if err := s.coord.DeleteRecipe(r.Context(), u, id); err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"deleted": true})
}

func (s *Server) handleSetRecipeVisibility(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	var req visibilityRequest
	if err := decodeAndValidate(r, &req); err != nil {
		writeError(w, err)
		return
	}
	updated, err := s.coord.SetRecipeVisibility(r.Context(), u, id, recipe.VisibilityStatus(req.VisibilityStatus))
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (s *Server) handleListPendingRecipes(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	items, err := s.coord.ListPendingRecipes(r.Context(), u)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, items)
}

func (s *Server) handleModerateRecipe(w http.ResponseWriter, r *http.Request) {
	u := userFromContext(r.Context())
	if u == nil {
		writeError(w, shared.ErrUnauthorized)
		return
	}
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		writeError(w, shared.ErrValidation)
		return
	}
	var req moderateRecipeRequest
	if err := decodeAndValidate(r, &req); err != nil {
		writeError(w, err)
		return
	}
	rec, err := s.coord.ModerateRecipe(r.Context(), u, id, req.Decision, req.Note)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, rec)
}
