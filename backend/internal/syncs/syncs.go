package syncs

import (
	"context"
	"time"

	"github.com/google/uuid"

	"github.com/resepku/backend/internal/concepts/auth"
	"github.com/resepku/backend/internal/concepts/category"
	"github.com/resepku/backend/internal/concepts/favorite"
	"github.com/resepku/backend/internal/concepts/moderation"
	"github.com/resepku/backend/internal/concepts/recipe"
	"github.com/resepku/backend/internal/concepts/review"
	"github.com/resepku/backend/internal/shared"
)

type EnrichedRecipe struct {
	ID               uuid.UUID               `json:"id"`
	AuthorID         uuid.UUID               `json:"author_id"`
	AuthorName       string                  `json:"author_name"`
	CategoryID       uuid.UUID               `json:"category_id"`
	CategoryName     string                  `json:"category_name"`
	Title            string                  `json:"title"`
	Description      string                  `json:"description"`
	Servings         int                     `json:"servings"`
	CookTimeMinutes  int                     `json:"cook_time_minutes"`
	ImageURL         *string                 `json:"image_url,omitempty"`
	VisibilityStatus recipe.VisibilityStatus `json:"visibility_status"`
	CreatedAt        time.Time               `json:"created_at"`
	FavoritedAt      *time.Time              `json:"favorited_at,omitempty"`
	AvgRating        float64                 `json:"avg_rating"`
	ReviewCount      int                     `json:"review_count"`
	Ingredients      []recipe.Ingredient     `json:"ingredients"`
	Steps            []recipe.Step           `json:"steps"`
}

type EnrichedReview struct {
	ID        uuid.UUID `json:"id"`
	RecipeID  uuid.UUID `json:"recipe_id"`
	UserID    uuid.UUID `json:"user_id"`
	UserName  string    `json:"user_name"`
	Rating    int       `json:"rating"`
	Comment   string    `json:"comment"`
	CreatedAt time.Time `json:"created_at"`
}

type EnrichedReport struct {
	ID          uuid.UUID             `json:"id"`
	ReporterID  uuid.UUID             `json:"reporter_id"`
	TargetID    uuid.UUID             `json:"target_id"`
	TargetType  moderation.TargetType `json:"target_type"`
	Reason      string                `json:"reason"`
	Status      moderation.ReportStatus `json:"status"`
	CreatedAt   time.Time             `json:"created_at"`
	RecipeID    *uuid.UUID            `json:"recipe_id,omitempty"`
	RecipeTitle string                `json:"recipe_title,omitempty"`
	TargetText  string                `json:"target_text,omitempty"`
}

type Coordinator struct {
	Auth       *auth.Service
	Category   *category.Service
	Recipe     *recipe.Service
	Favorite   *favorite.Service
	Review     *review.Service
	Moderation *moderation.Service
}

func NewCoordinator(
	a *auth.Service,
	c *category.Service,
	r *recipe.Service,
	f *favorite.Service,
	rv *review.Service,
	m *moderation.Service,
) *Coordinator {
	return &Coordinator{
		Auth:       a,
		Category:   c,
		Recipe:     r,
		Favorite:   f,
		Review:     rv,
		Moderation: m,
	}
}

func requireMemberOrAdmin(u *auth.User) error {
	if u == nil || u.Role == auth.RoleVisitor {
		return shared.ErrUnauthorized
	}
	return nil
}

func requireAdmin(u *auth.User) error {
	if u == nil || u.Role == auth.RoleVisitor {
		return shared.ErrUnauthorized
	}
	if u.Role != auth.RoleAdmin {
		return shared.ErrForbidden
	}
	return nil
}

func (c *Coordinator) enrichRecipe(ctx context.Context, r recipe.Recipe) EnrichedRecipe {
	authorName := "Anak Kos"
	if u, err := c.Auth.GetUser(ctx, r.AuthorID); err == nil {
		authorName = u.Name
	}
	catName := "Lainnya"
	if cat, err := c.Category.GetCategory(ctx, r.CategoryID); err == nil {
		catName = cat.Name
	}
	stats, _ := c.Review.GetRecipeRatingStats(ctx, r.ID)

	return EnrichedRecipe{
		ID:               r.ID,
		AuthorID:         r.AuthorID,
		AuthorName:       authorName,
		CategoryID:       r.CategoryID,
		CategoryName:     catName,
		Title:            r.Title,
		Description:      r.Description,
		Servings:         r.Servings,
		CookTimeMinutes:  r.CookTimeMinutes,
		ImageURL:         r.ImageURL,
		VisibilityStatus: r.VisibilityStatus,
		CreatedAt:        r.CreatedAt,
		AvgRating:        stats.AvgRating,
		ReviewCount:      stats.ReviewCount,
		Ingredients:      r.Ingredients,
		Steps:            r.Steps,
	}
}

// ---------------------------------------------------------------------------
// Recipes & Categories
// ---------------------------------------------------------------------------

func (c *Coordinator) SearchRecipes(ctx context.Context, q recipe.SearchQuery) ([]EnrichedRecipe, int64, error) {
	q.IncludeHidden = false
	recs, total, err := c.Recipe.SearchRecipes(ctx, q)
	if err != nil {
		return nil, 0, err
	}
	out := make([]EnrichedRecipe, 0, len(recs))
	for _, r := range recs {
		out = append(out, c.enrichRecipe(ctx, r))
	}
	return out, total, nil
}

func (c *Coordinator) ListAllRecipesForAdmin(ctx context.Context, admin *auth.User, q recipe.SearchQuery) ([]EnrichedRecipe, int64, error) {
	if err := requireAdmin(admin); err != nil {
		return nil, 0, err
	}
	q.IncludeHidden = true
	recs, total, err := c.Recipe.SearchRecipes(ctx, q)
	if err != nil {
		return nil, 0, err
	}
	out := make([]EnrichedRecipe, 0, len(recs))
	for _, r := range recs {
		out = append(out, c.enrichRecipe(ctx, r))
	}
	return out, total, nil
}

func (c *Coordinator) GetRecipeDetail(ctx context.Context, viewer *auth.User, id uuid.UUID) (EnrichedRecipe, error) {
	rec, err := c.Recipe.GetRecipe(ctx, id)
	if err != nil {
		return EnrichedRecipe{}, err
	}
	if rec.VisibilityStatus == recipe.VisibilityHidden {
		if viewer == nil || (viewer.Role != auth.RoleAdmin && viewer.ID != rec.AuthorID) {
			return EnrichedRecipe{}, shared.ErrNotFound
		}
	}
	return c.enrichRecipe(ctx, rec), nil
}

func (c *Coordinator) ListMyRecipes(ctx context.Context, user *auth.User) ([]EnrichedRecipe, error) {
	if err := requireMemberOrAdmin(user); err != nil {
		return nil, err
	}
	recs, err := c.Recipe.ListByAuthor(ctx, user.ID)
	if err != nil {
		return nil, err
	}
	out := make([]EnrichedRecipe, 0, len(recs))
	for _, r := range recs {
		out = append(out, c.enrichRecipe(ctx, r))
	}
	return out, nil
}

func (c *Coordinator) CreateRecipe(ctx context.Context, user *auth.User, in recipe.RecipeInput) (EnrichedRecipe, error) {
	if err := requireMemberOrAdmin(user); err != nil {
		return EnrichedRecipe{}, err
	}
	if _, err := c.Category.GetCategory(ctx, in.CategoryID); err != nil {
		return EnrichedRecipe{}, shared.ErrValidation
	}
	rec, err := c.Recipe.CreateRecipe(ctx, user.ID, in)
	if err != nil {
		return EnrichedRecipe{}, err
	}
	return c.enrichRecipe(ctx, rec), nil
}

func (c *Coordinator) UpdateRecipe(ctx context.Context, user *auth.User, id uuid.UUID, in recipe.RecipeInput) (EnrichedRecipe, error) {
	if err := requireMemberOrAdmin(user); err != nil {
		return EnrichedRecipe{}, err
	}
	existing, err := c.Recipe.GetRecipe(ctx, id)
	if err != nil {
		return EnrichedRecipe{}, err
	}
	if existing.AuthorID != user.ID && user.Role != auth.RoleAdmin {
		return EnrichedRecipe{}, shared.ErrForbidden
	}
	if _, err := c.Category.GetCategory(ctx, in.CategoryID); err != nil {
		return EnrichedRecipe{}, shared.ErrValidation
	}
	updated, err := c.Recipe.UpdateRecipe(ctx, id, in)
	if err != nil {
		return EnrichedRecipe{}, err
	}
	return c.enrichRecipe(ctx, updated), nil
}

func (c *Coordinator) DeleteRecipe(ctx context.Context, user *auth.User, id uuid.UUID) error {
	if err := requireMemberOrAdmin(user); err != nil {
		return err
	}
	existing, err := c.Recipe.GetRecipe(ctx, id)
	if err != nil {
		return err
	}
	if existing.AuthorID != user.ID && user.Role != auth.RoleAdmin {
		return shared.ErrForbidden
	}
	if err := c.Recipe.DeleteRecipe(ctx, id); err != nil {
		return err
	}
	_ = c.Favorite.RemoveAllForRecipe(ctx, id)
	_ = c.Review.RemoveAllForRecipe(ctx, id)
	return nil
}

func (c *Coordinator) SetRecipeVisibility(ctx context.Context, admin *auth.User, id uuid.UUID, status recipe.VisibilityStatus) (EnrichedRecipe, error) {
	if err := requireAdmin(admin); err != nil {
		return EnrichedRecipe{}, err
	}
	rec, err := c.Recipe.SetVisibility(ctx, id, status)
	if err != nil {
		return EnrichedRecipe{}, err
	}
	return c.enrichRecipe(ctx, rec), nil
}

// ---------------------------------------------------------------------------
// Favorites
// ---------------------------------------------------------------------------

func (c *Coordinator) ListFavorites(ctx context.Context, user *auth.User) ([]EnrichedRecipe, error) {
	if err := requireMemberOrAdmin(user); err != nil {
		return nil, err
	}
	entries, err := c.Favorite.ListUserFavoriteEntries(ctx, user.ID)
	if err != nil {
		return nil, err
	}
	out := make([]EnrichedRecipe, 0, len(entries))
	for _, entry := range entries {
		rec, err := c.Recipe.GetRecipe(ctx, entry.RecipeID)
		if err != nil || rec.VisibilityStatus != recipe.VisibilityPublished {
			continue
		}
		enriched := c.enrichRecipe(ctx, rec)
		favAt := entry.CreatedAt
		enriched.FavoritedAt = &favAt
		out = append(out, enriched)
	}
	return out, nil
}

func (c *Coordinator) ToggleFavorite(ctx context.Context, user *auth.User, recipeID uuid.UUID) (bool, error) {
	if err := requireMemberOrAdmin(user); err != nil {
		return false, err
	}
	rec, err := c.Recipe.GetRecipe(ctx, recipeID)
	if err != nil || rec.VisibilityStatus != recipe.VisibilityPublished {
		return false, shared.ErrNotFound
	}
	return c.Favorite.ToggleFavorite(ctx, user.ID, recipeID)
}

func (c *Coordinator) RemoveFavorite(ctx context.Context, user *auth.User, recipeID uuid.UUID) error {
	if err := requireMemberOrAdmin(user); err != nil {
		return err
	}
	return c.Favorite.RemoveFavorite(ctx, user.ID, recipeID)
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

func (c *Coordinator) ListReviews(ctx context.Context, recipeID uuid.UUID) ([]EnrichedReview, error) {
	revs, err := c.Review.ListRecipeReviews(ctx, recipeID, false)
	if err != nil {
		return nil, err
	}
	out := make([]EnrichedReview, 0, len(revs))
	for _, rv := range revs {
		userName := "Anak Kos"
		if u, err := c.Auth.GetUser(ctx, rv.UserID); err == nil {
			userName = u.Name
		}
		out = append(out, EnrichedReview{
			ID:        rv.ID,
			RecipeID:  rv.RecipeID,
			UserID:    rv.UserID,
			UserName:  userName,
			Rating:    rv.Rating,
			Comment:   rv.Comment,
			CreatedAt: rv.CreatedAt,
		})
	}
	return out, nil
}

func (c *Coordinator) AddReview(ctx context.Context, user *auth.User, recipeID uuid.UUID, rating int, comment string) (EnrichedReview, error) {
	if err := requireMemberOrAdmin(user); err != nil {
		return EnrichedReview{}, err
	}
	rec, err := c.Recipe.GetRecipe(ctx, recipeID)
	if err != nil || rec.VisibilityStatus != recipe.VisibilityPublished {
		return EnrichedReview{}, shared.ErrNotFound
	}
	rv, err := c.Review.AddReview(ctx, recipeID, user.ID, rating, comment)
	if err != nil {
		return EnrichedReview{}, err
	}
	return EnrichedReview{
		ID:        rv.ID,
		RecipeID:  rv.RecipeID,
		UserID:    rv.UserID,
		UserName:  user.Name,
		Rating:    rv.Rating,
		Comment:   rv.Comment,
		CreatedAt: rv.CreatedAt,
	}, nil
}

func (c *Coordinator) DeleteReview(ctx context.Context, user *auth.User, reviewID uuid.UUID) error {
	if err := requireMemberOrAdmin(user); err != nil {
		return err
	}
	existing, err := c.Review.GetReview(ctx, reviewID)
	if err != nil {
		return err
	}
	if existing.UserID != user.ID && user.Role != auth.RoleAdmin {
		return shared.ErrForbidden
	}
	return c.Review.DeleteReview(ctx, reviewID)
}

// ---------------------------------------------------------------------------
// Moderation & Admin
// ---------------------------------------------------------------------------

func (c *Coordinator) SubmitReport(ctx context.Context, user *auth.User, targetID uuid.UUID, targetType moderation.TargetType, reason string) (moderation.Report, error) {
	if err := requireMemberOrAdmin(user); err != nil {
		return moderation.Report{}, err
	}
	switch targetType {
	case moderation.TargetRecipe:
		if _, err := c.Recipe.GetRecipe(ctx, targetID); err != nil {
			return moderation.Report{}, shared.ErrNotFound
		}
	case moderation.TargetReview:
		if _, err := c.Review.GetReview(ctx, targetID); err != nil {
			return moderation.Report{}, shared.ErrNotFound
		}
	default:
		return moderation.Report{}, shared.ErrValidation
	}
	return c.Moderation.SubmitReport(ctx, user.ID, targetID, targetType, reason)
}

func (c *Coordinator) ListReports(ctx context.Context, admin *auth.User) ([]EnrichedReport, error) {
	if err := requireAdmin(admin); err != nil {
		return nil, err
	}
	reps, err := c.Moderation.ListReports(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]EnrichedReport, 0, len(reps))
	for _, rep := range reps {
		item := EnrichedReport{
			ID:         rep.ID,
			ReporterID: rep.ReporterID,
			TargetID:   rep.TargetID,
			TargetType: rep.TargetType,
			Reason:     rep.Reason,
			Status:     rep.Status,
			CreatedAt:  rep.CreatedAt,
		}
		switch rep.TargetType {
		case moderation.TargetRecipe:
			if rec, err := c.Recipe.GetRecipe(ctx, rep.TargetID); err == nil {
				rid := rec.ID
				item.RecipeID = &rid
				item.RecipeTitle = rec.Title
				item.TargetText = rec.Description
			}
		case moderation.TargetReview:
			if rv, err := c.Review.GetReview(ctx, rep.TargetID); err == nil {
				rid := rv.RecipeID
				item.RecipeID = &rid
				item.TargetText = rv.Comment
				if rec, err := c.Recipe.GetRecipe(ctx, rv.RecipeID); err == nil {
					item.RecipeTitle = rec.Title
				}
			}
		}
		out = append(out, item)
	}
	return out, nil
}

func (c *Coordinator) ResolveReport(ctx context.Context, admin *auth.User, reportID uuid.UUID, action moderation.Action) (moderation.Report, error) {
	if err := requireAdmin(admin); err != nil {
		return moderation.Report{}, err
	}
	rep, err := c.Moderation.ResolveReport(ctx, reportID, action)
	if err != nil {
		return moderation.Report{}, err
	}
	if action == moderation.ActionHide {
		switch rep.TargetType {
		case moderation.TargetRecipe:
			_, _ = c.Recipe.SetVisibility(ctx, rep.TargetID, recipe.VisibilityHidden)
		case moderation.TargetReview:
			_, _ = c.Review.SetReviewStatus(ctx, rep.TargetID, review.StatusHidden)
		}
	}
	return rep, nil
}

func (c *Coordinator) CreateCategory(ctx context.Context, admin *auth.User, name, desc string) (category.Category, error) {
	if err := requireAdmin(admin); err != nil {
		return category.Category{}, err
	}
	return c.Category.CreateCategory(ctx, name, desc)
}

func (c *Coordinator) UpdateCategory(ctx context.Context, admin *auth.User, id uuid.UUID, name, desc string) (category.Category, error) {
	if err := requireAdmin(admin); err != nil {
		return category.Category{}, err
	}
	return c.Category.UpdateCategory(ctx, id, name, desc)
}

func (c *Coordinator) DeleteCategory(ctx context.Context, admin *auth.User, id uuid.UUID) error {
	if err := requireAdmin(admin); err != nil {
		return err
	}
	return c.Category.DeleteCategory(ctx, id)
}

func (c *Coordinator) ListUsers(ctx context.Context, admin *auth.User) ([]auth.User, error) {
	if err := requireAdmin(admin); err != nil {
		return nil, err
	}
	return c.Auth.ListUsers(ctx)
}

func (c *Coordinator) UpdateUserRole(ctx context.Context, admin *auth.User, targetUserID uuid.UUID, role auth.Role) (auth.User, error) {
	if err := requireAdmin(admin); err != nil {
		return auth.User{}, err
	}
	return c.Auth.UpdateUserRole(ctx, targetUserID, role)
}

func (c *Coordinator) SetUserBlocked(ctx context.Context, admin *auth.User, targetUserID uuid.UUID, blocked bool) (auth.User, error) {
	if err := requireAdmin(admin); err != nil {
		return auth.User{}, err
	}
	if admin.ID == targetUserID {
		return auth.User{}, shared.ErrValidation
	}
	return c.Auth.SetUserBlocked(ctx, targetUserID, blocked)
}

func (c *Coordinator) ChangeMyEmail(ctx context.Context, user *auth.User, newEmail, currentPassword string) (auth.User, error) {
	if err := requireMemberOrAdmin(user); err != nil {
		return auth.User{}, err
	}
	return c.Auth.ChangeEmail(ctx, user.ID, newEmail, currentPassword)
}

func (c *Coordinator) ChangeMyPassword(ctx context.Context, user *auth.User, currentPassword, newPassword string) error {
	if err := requireMemberOrAdmin(user); err != nil {
		return err
	}
	return c.Auth.ChangePassword(ctx, user.ID, currentPassword, newPassword)
}

func (c *Coordinator) AdminUpdateUserCredentials(ctx context.Context, admin *auth.User, targetUserID uuid.UUID, newEmail, newPassword *string) (auth.User, error) {
	if err := requireAdmin(admin); err != nil {
		return auth.User{}, err
	}
	return c.Auth.AdminUpdateCredentials(ctx, targetUserID, newEmail, newPassword)
}
