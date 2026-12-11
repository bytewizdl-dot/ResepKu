package syncs

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"

	"github.com/resepku/backend/internal/concepts/auth"
	"github.com/resepku/backend/internal/concepts/category"
	"github.com/resepku/backend/internal/concepts/favorite"
	"github.com/resepku/backend/internal/concepts/moderation"
	"github.com/resepku/backend/internal/concepts/notification"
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
	ModerationNote   string                  `json:"moderation_note,omitempty"`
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
	Auth         *auth.Service
	Category     *category.Service
	Recipe       *recipe.Service
	Favorite     *favorite.Service
	Review       *review.Service
	Moderation   *moderation.Service
	Notification *notification.Service
}

func NewCoordinator(
	a *auth.Service,
	c *category.Service,
	r *recipe.Service,
	f *favorite.Service,
	rv *review.Service,
	m *moderation.Service,
	n *notification.Service,
) *Coordinator {
	return &Coordinator{
		Auth:         a,
		Category:     c,
		Recipe:       r,
		Favorite:     f,
		Review:       rv,
		Moderation:   m,
		Notification: n,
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
		ModerationNote:   r.ModerationNote,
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
	if rec.VisibilityStatus != recipe.VisibilityPublished {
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

func (c *Coordinator) notifyAdmins(ctx context.Context, recipeID *uuid.UUID, notifType notification.Type, title, message string) {
	if c.Notification == nil || c.Auth == nil {
		return
	}
	users, err := c.Auth.ListUsers(ctx)
	if err != nil {
		return
	}
	for _, u := range users {
		if u.Role == auth.RoleAdmin && !u.IsBlocked {
			_, _ = c.Notification.Notify(ctx, u.ID, recipeID, notifType, title, message)
		}
	}
}

func normalizeText(s string) string {
	return strings.ToLower(strings.Join(strings.Fields(s), " "))
}

func recipeContentKey(authorID, categoryID uuid.UUID, title, description string, servings, cookTimeMinutes int) string {
	return fmt.Sprintf(
		"%s|%s|%s|%s|%d|%d",
		authorID.String(),
		categoryID.String(),
		normalizeText(title),
		normalizeText(description),
		servings,
		cookTimeMinutes,
	)
}

func truncateText(s string, maxRunes int) string {
	trimmed := strings.TrimSpace(s)
	runes := []rune(trimmed)
	if len(runes) <= maxRunes {
		return trimmed
	}
	return strings.TrimSpace(string(runes[:maxRunes])) + "..."
}

func (c *Coordinator) CreateRecipe(ctx context.Context, user *auth.User, in recipe.RecipeInput) (EnrichedRecipe, error) {
	if err := requireMemberOrAdmin(user); err != nil {
		return EnrichedRecipe{}, err
	}
	if _, err := c.Category.GetCategory(ctx, in.CategoryID); err != nil {
		return EnrichedRecipe{}, shared.ErrValidation
	}
	if user.Role == auth.RoleAdmin {
		in.InitialStatus = recipe.VisibilityPublished
	} else {
		in.InitialStatus = recipe.VisibilityPending
	}
	if existing, err := c.Recipe.ListByAuthor(ctx, user.ID); err == nil {
		targetKey := recipeContentKey(user.ID, in.CategoryID, in.Title, in.Description, in.Servings, in.CookTimeMinutes)
		for _, r := range existing {
			if recipeContentKey(r.AuthorID, r.CategoryID, r.Title, r.Description, r.Servings, r.CookTimeMinutes) != targetKey {
				continue
			}
			if in.InitialStatus == recipe.VisibilityPending && r.VisibilityStatus == recipe.VisibilityPending {
				return c.enrichRecipe(ctx, r), nil
			}
			if in.InitialStatus == recipe.VisibilityPublished && r.VisibilityStatus == recipe.VisibilityPublished && time.Since(r.CreatedAt) < 10*time.Second {
				return c.enrichRecipe(ctx, r), nil
			}
		}
	}
	rec, err := c.Recipe.CreateRecipe(ctx, user.ID, in)
	if err != nil {
		return EnrichedRecipe{}, err
	}
	if rec.VisibilityStatus == recipe.VisibilityPending && c.Notification != nil {
		rid := rec.ID
		_, _ = c.Notification.Notify(
			ctx,
			user.ID,
			&rid,
			notification.TypeRecipePending,
			"Resep Menunggu Verifikasi",
			fmt.Sprintf("Resep \"%s\" sedang dalam moderasi oleh admin.", rec.Title),
		)
		c.notifyAdmins(
			ctx,
			&rid,
			notification.TypeRecipePending,
			"Pengajuan Resep Baru",
			fmt.Sprintf("%s mengajukan resep \"%s\" untuk diverifikasi.", user.Name, rec.Title),
		)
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
	if existing.VisibilityStatus == recipe.VisibilityHidden && user.Role != auth.RoleAdmin {
		return EnrichedRecipe{}, shared.ErrForbidden
	}
	if _, err := c.Category.GetCategory(ctx, in.CategoryID); err != nil {
		return EnrichedRecipe{}, shared.ErrValidation
	}
	updated, err := c.Recipe.UpdateRecipe(ctx, id, in)
	if err != nil {
		return EnrichedRecipe{}, err
	}
	if user.Role == auth.RoleMember && existing.VisibilityStatus == recipe.VisibilityRejected {
		if moderated, err := c.Recipe.SetModerationStatus(ctx, id, recipe.VisibilityPending, ""); err == nil {
			updated = moderated
			if c.Notification != nil {
				rid := updated.ID
				_, _ = c.Notification.Notify(
					ctx,
					updated.AuthorID,
					&rid,
					notification.TypeRecipePending,
					"Resep Diajukan Ulang",
					fmt.Sprintf("Resep \"%s\" sedang dalam moderasi ulang oleh admin.", updated.Title),
				)
				c.notifyAdmins(
					ctx,
					&rid,
					notification.TypeRecipePending,
					"Pengajuan Ulang Resep",
					fmt.Sprintf("%s mengajukan ulang resep \"%s\" untuk diverifikasi.", user.Name, updated.Title),
				)
			}
		}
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
	if rec.AuthorID == user.ID {
		return false, shared.ErrForbidden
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
	if rec.AuthorID == user.ID {
		return EnrichedReview{}, shared.ErrForbidden
	}
	rv, err := c.Review.AddReview(ctx, recipeID, user.ID, rating, comment)
	if err != nil {
		return EnrichedReview{}, err
	}
	if c.Notification != nil && rec.AuthorID != user.ID {
		rid := rec.ID
		_, _ = c.Notification.Notify(
			ctx,
			rec.AuthorID,
			&rid,
			notification.TypeRecipeReviewed,
			"Ulasan Baru pada Resepmu",
			fmt.Sprintf("%s memberi rating %d/5 pada resep \"%s\": %s", user.Name, rv.Rating, rec.Title, truncateText(rv.Comment, 120)),
		)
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
	if err := c.Review.DeleteReview(ctx, reviewID); err != nil {
		return err
	}
	if c.Moderation != nil {
		_ = c.Moderation.ResolvePendingByTarget(ctx, moderation.TargetReview, reviewID, moderation.StatusDismissed)
	}
	return nil
}

// ---------------------------------------------------------------------------
// Moderation & Admin
// ---------------------------------------------------------------------------

func (c *Coordinator) SubmitReport(ctx context.Context, user *auth.User, targetID uuid.UUID, targetType moderation.TargetType, reason string) (moderation.Report, error) {
	if err := requireMemberOrAdmin(user); err != nil {
		return moderation.Report{}, err
	}
	var (
		notifRecipeID *uuid.UUID
		notifType     notification.Type
		notifTitle    string
		notifTarget   string
	)
	switch targetType {
	case moderation.TargetRecipe:
		rec, err := c.Recipe.GetRecipe(ctx, targetID)
		if err != nil {
			return moderation.Report{}, shared.ErrNotFound
		}
		if rec.AuthorID == user.ID {
			return moderation.Report{}, shared.ErrForbidden
		}
		if rec.VisibilityStatus != recipe.VisibilityPublished {
			return moderation.Report{}, shared.ErrNotFound
		}
		rid := rec.ID
		notifRecipeID = &rid
		notifType = notification.TypeRecipeReported
		notifTitle = "Laporan Resep Baru"
		notifTarget = fmt.Sprintf("resep \"%s\"", rec.Title)
	case moderation.TargetReview:
		rv, err := c.Review.GetReview(ctx, targetID)
		if err != nil {
			return moderation.Report{}, shared.ErrNotFound
		}
		if rv.UserID == user.ID {
			return moderation.Report{}, shared.ErrForbidden
		}
		rid := rv.RecipeID
		notifRecipeID = &rid
		notifType = notification.TypeReviewReported
		notifTitle = "Laporan Ulasan Baru"
		if rec, err := c.Recipe.GetRecipe(ctx, rv.RecipeID); err == nil {
			notifTarget = fmt.Sprintf("ulasan pada resep \"%s\"", rec.Title)
		} else {
			notifTarget = "sebuah ulasan"
		}
	default:
		return moderation.Report{}, shared.ErrValidation
	}
	rep, err := c.Moderation.SubmitReport(ctx, user.ID, targetID, targetType, reason)
	if err != nil {
		return moderation.Report{}, err
	}
	c.notifyAdmins(
		ctx,
		notifRecipeID,
		notifType,
		notifTitle,
		fmt.Sprintf("%s melaporkan %s: %s", user.Name, notifTarget, rep.Reason),
	)
	return rep, nil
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
		_ = c.Moderation.ResolvePendingByTarget(ctx, rep.TargetType, rep.TargetID, moderation.StatusResolvedHidden)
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
	if _, total, err := c.Recipe.SearchRecipes(ctx, recipe.SearchQuery{
		CategoryID:    &id,
		IncludeHidden: true,
		Page:          1,
		Limit:         1,
	}); err != nil {
		return err
	} else if total > 0 {
		return shared.ErrConflict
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

func (c *Coordinator) ListPendingRecipes(ctx context.Context, admin *auth.User) ([]EnrichedRecipe, error) {
	if err := requireAdmin(admin); err != nil {
		return nil, err
	}
	recs, err := c.Recipe.ListPendingRecipes(ctx)
	if err != nil {
		return nil, err
	}
	seenKeys := make(map[string]struct{}, len(recs))
	out := make([]EnrichedRecipe, 0, len(recs))
	for _, r := range recs {
		key := recipeContentKey(r.AuthorID, r.CategoryID, r.Title, r.Description, r.Servings, r.CookTimeMinutes)
		if _, dup := seenKeys[key]; dup {
			continue
		}
		seenKeys[key] = struct{}{}
		out = append(out, c.enrichRecipe(ctx, r))
	}
	return out, nil
}

func (c *Coordinator) ModerateRecipe(ctx context.Context, admin *auth.User, recipeID uuid.UUID, decision, note string) (EnrichedRecipe, error) {
	if err := requireAdmin(admin); err != nil {
		return EnrichedRecipe{}, err
	}
	var nextStatus recipe.VisibilityStatus
	cleanNote := strings.TrimSpace(note)
	switch decision {
	case "approve":
		nextStatus = recipe.VisibilityPublished
	case "reject":
		nextStatus = recipe.VisibilityRejected
		if cleanNote == "" {
			cleanNote = "Resep belum memenuhi pedoman komunitas."
		}
	default:
		return EnrichedRecipe{}, shared.ErrValidation
	}

	existing, err := c.Recipe.GetRecipe(ctx, recipeID)
	if err != nil {
		return EnrichedRecipe{}, err
	}
	if existing.VisibilityStatus == nextStatus && (nextStatus == recipe.VisibilityPublished || existing.ModerationNote == cleanNote) {
		return c.enrichRecipe(ctx, existing), nil
	}

	rec, err := c.Recipe.SetModerationStatus(ctx, recipeID, nextStatus, cleanNote)
	if err != nil {
		return EnrichedRecipe{}, err
	}
	if authorRecipes, err := c.Recipe.ListByAuthor(ctx, rec.AuthorID); err == nil {
		targetKey := recipeContentKey(rec.AuthorID, rec.CategoryID, rec.Title, rec.Description, rec.Servings, rec.CookTimeMinutes)
		for _, other := range authorRecipes {
			if other.ID == rec.ID || other.VisibilityStatus != recipe.VisibilityPending {
				continue
			}
			if recipeContentKey(other.AuthorID, other.CategoryID, other.Title, other.Description, other.Servings, other.CookTimeMinutes) == targetKey {
				if delErr := c.Recipe.DeleteRecipe(ctx, other.ID); delErr == nil {
					_ = c.Favorite.RemoveAllForRecipe(ctx, other.ID)
					_ = c.Review.RemoveAllForRecipe(ctx, other.ID)
				}
			}
		}
	}
	if c.Notification != nil {
		rid := rec.ID
		if nextStatus == recipe.VisibilityPublished {
			_, _ = c.Notification.Notify(
				ctx,
				rec.AuthorID,
				&rid,
				notification.TypeRecipeApproved,
				"Resep Disetujui",
				fmt.Sprintf("Selamat! Resep \"%s\" telah disetujui dan dipublikasikan oleh admin.", rec.Title),
			)
		} else {
			_, _ = c.Notification.Notify(
				ctx,
				rec.AuthorID,
				&rid,
				notification.TypeRecipeRejected,
				"Resep Ditolak",
				fmt.Sprintf("Resep \"%s\" ditolak oleh admin. Alasan: %s", rec.Title, cleanNote),
			)
		}
	}
	return c.enrichRecipe(ctx, rec), nil
}

func (c *Coordinator) ListMyNotifications(ctx context.Context, user *auth.User) ([]notification.Notification, int64, error) {
	if err := requireMemberOrAdmin(user); err != nil {
		return nil, 0, err
	}
	items, err := c.Notification.ListForUser(ctx, user.ID)
	if err != nil {
		return nil, 0, err
	}
	unread, err := c.Notification.CountUnread(ctx, user.ID)
	if err != nil {
		return nil, 0, err
	}
	return items, unread, nil
}

func (c *Coordinator) MarkNotificationRead(ctx context.Context, user *auth.User, notifID uuid.UUID) (notification.Notification, error) {
	if err := requireMemberOrAdmin(user); err != nil {
		return notification.Notification{}, err
	}
	return c.Notification.MarkRead(ctx, user.ID, notifID)
}

func (c *Coordinator) MarkAllNotificationsRead(ctx context.Context, user *auth.User) error {
	if err := requireMemberOrAdmin(user); err != nil {
		return err
	}
	return c.Notification.MarkAllRead(ctx, user.ID)
}
