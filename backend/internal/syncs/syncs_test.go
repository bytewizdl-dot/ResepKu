package syncs_test

import (
	"context"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"

	"github.com/resepku/backend/internal/concepts/auth"
	"github.com/resepku/backend/internal/concepts/category"
	"github.com/resepku/backend/internal/concepts/favorite"
	"github.com/resepku/backend/internal/concepts/moderation"
	"github.com/resepku/backend/internal/concepts/notification"
	"github.com/resepku/backend/internal/concepts/recipe"
	"github.com/resepku/backend/internal/concepts/review"
	"github.com/resepku/backend/internal/db"
	"github.com/resepku/backend/internal/shared"
	"github.com/resepku/backend/internal/syncs"
)

type memStore struct {
	users       map[uuid.UUID]db.User
	byEmail     map[string]uuid.UUID
	sessions    map[string]db.Session
	categories  map[uuid.UUID]db.Category
	recipes     map[uuid.UUID]db.Recipe
	ingredients map[uuid.UUID][]db.RecipeIngredient
	steps       map[uuid.UUID][]db.RecipeStep
	favorites     map[uuid.UUID]map[uuid.UUID]bool
	reviews       map[uuid.UUID]db.Review
	reports       map[uuid.UUID]db.Report
	notifications map[uuid.UUID]db.Notification
}

func newMemStore() *memStore {
	return &memStore{
		users:         make(map[uuid.UUID]db.User),
		byEmail:       make(map[string]uuid.UUID),
		sessions:      make(map[string]db.Session),
		categories:    make(map[uuid.UUID]db.Category),
		recipes:       make(map[uuid.UUID]db.Recipe),
		ingredients:   make(map[uuid.UUID][]db.RecipeIngredient),
		steps:         make(map[uuid.UUID][]db.RecipeStep),
		favorites:     make(map[uuid.UUID]map[uuid.UUID]bool),
		reviews:       make(map[uuid.UUID]db.Review),
		reports:       make(map[uuid.UUID]db.Report),
		notifications: make(map[uuid.UUID]db.Notification),
	}
}

func (m *memStore) CreateUser(_ context.Context, arg db.CreateUserParams) (db.User, error) {
	u := db.User{ID: arg.ID, Name: arg.Name, Email: arg.Email, PasswordHash: arg.PasswordHash, Role: arg.Role, CreatedAt: time.Now()}
	m.users[u.ID] = u
	m.byEmail[strings.ToLower(u.Email)] = u.ID
	return u, nil
}
func (m *memStore) GetUserByEmail(_ context.Context, email string) (db.User, error) {
	id, ok := m.byEmail[strings.ToLower(email)]
	if !ok {
		return db.User{}, pgx.ErrNoRows
	}
	return m.users[id], nil
}
func (m *memStore) GetUserByID(_ context.Context, id uuid.UUID) (db.User, error) {
	u, ok := m.users[id]
	if !ok {
		return db.User{}, pgx.ErrNoRows
	}
	return u, nil
}
func (m *memStore) ListUsers(_ context.Context) ([]db.ListUsersRow, error) {
	var out []db.ListUsersRow
	for _, u := range m.users {
		out = append(out, db.ListUsersRow{ID: u.ID, Name: u.Name, Email: u.Email, Role: u.Role, CreatedAt: u.CreatedAt})
	}
	return out, nil
}
func (m *memStore) UpdateUserRole(_ context.Context, arg db.UpdateUserRoleParams) (db.UpdateUserRoleRow, error) {
	u, ok := m.users[arg.ID]
	if !ok {
		return db.UpdateUserRoleRow{}, pgx.ErrNoRows
	}
	u.Role = arg.Role
	m.users[arg.ID] = u
	return db.UpdateUserRoleRow{ID: u.ID, Name: u.Name, Email: u.Email, Role: u.Role, CreatedAt: u.CreatedAt}, nil
}
func (m *memStore) CreateSession(_ context.Context, arg db.CreateSessionParams) (db.Session, error) {
	s := db.Session{Token: arg.Token, UserID: arg.UserID, ExpiresAt: arg.ExpiresAt, CreatedAt: time.Now()}
	m.sessions[s.Token] = s
	return s, nil
}
func (m *memStore) GetSessionUser(_ context.Context, token string) (db.GetSessionUserRow, error) {
	s, ok := m.sessions[token]
	if !ok {
		return db.GetSessionUserRow{}, pgx.ErrNoRows
	}
	u := m.users[s.UserID]
	if u.IsBlocked {
		return db.GetSessionUserRow{}, pgx.ErrNoRows
	}
	return db.GetSessionUserRow{ID: u.ID, Name: u.Name, Email: u.Email, Role: u.Role, IsBlocked: u.IsBlocked, ExpiresAt: s.ExpiresAt}, nil
}
func (m *memStore) DeleteSession(_ context.Context, token string) error {
	delete(m.sessions, token)
	return nil
}
func (m *memStore) SetUserBlocked(_ context.Context, arg db.SetUserBlockedParams) (db.SetUserBlockedRow, error) {
	u, ok := m.users[arg.ID]
	if !ok {
		return db.SetUserBlockedRow{}, pgx.ErrNoRows
	}
	u.IsBlocked = arg.IsBlocked
	m.users[arg.ID] = u
	return db.SetUserBlockedRow{ID: u.ID, Name: u.Name, Email: u.Email, Role: u.Role, IsBlocked: u.IsBlocked, CreatedAt: u.CreatedAt}, nil
}
func (m *memStore) DeleteSessionsByUser(_ context.Context, userID uuid.UUID) error {
	for tok, s := range m.sessions {
		if s.UserID == userID {
			delete(m.sessions, tok)
		}
	}
	return nil
}
func (m *memStore) UpdateUserEmail(_ context.Context, arg db.UpdateUserEmailParams) (db.UpdateUserEmailRow, error) {
	u, ok := m.users[arg.ID]
	if !ok {
		return db.UpdateUserEmailRow{}, pgx.ErrNoRows
	}
	delete(m.byEmail, strings.ToLower(u.Email))
	u.Email = arg.Email
	m.users[arg.ID] = u
	m.byEmail[strings.ToLower(u.Email)] = u.ID
	return db.UpdateUserEmailRow{ID: u.ID, Name: u.Name, Email: u.Email, Role: u.Role, IsBlocked: u.IsBlocked, CreatedAt: u.CreatedAt}, nil
}
func (m *memStore) UpdateUserPassword(_ context.Context, arg db.UpdateUserPasswordParams) error {
	u, ok := m.users[arg.ID]
	if !ok {
		return pgx.ErrNoRows
	}
	u.PasswordHash = arg.PasswordHash
	m.users[arg.ID] = u
	return nil
}
func (m *memStore) ListCategories(_ context.Context) ([]db.Category, error) {
	var out []db.Category
	for _, c := range m.categories {
		out = append(out, c)
	}
	return out, nil
}
func (m *memStore) GetCategoryByID(_ context.Context, id uuid.UUID) (db.Category, error) {
	c, ok := m.categories[id]
	if !ok {
		return db.Category{}, pgx.ErrNoRows
	}
	return c, nil
}
func (m *memStore) GetCategoryByName(_ context.Context, name string) (db.Category, error) {
	for _, c := range m.categories {
		if strings.EqualFold(c.Name, name) {
			return c, nil
		}
	}
	return db.Category{}, pgx.ErrNoRows
}
func (m *memStore) CreateCategory(_ context.Context, arg db.CreateCategoryParams) (db.Category, error) {
	c := db.Category(arg)
	m.categories[c.ID] = c
	return c, nil
}
func (m *memStore) UpdateCategory(_ context.Context, arg db.UpdateCategoryParams) (db.Category, error) {
	c := db.Category(arg)
	m.categories[c.ID] = c
	return c, nil
}
func (m *memStore) DeleteCategory(_ context.Context, id uuid.UUID) error {
	delete(m.categories, id)
	return nil
}
func (m *memStore) ListRecipesFiltered(_ context.Context, arg db.ListRecipesFilteredParams) ([]db.Recipe, error) {
	var out []db.Recipe
	for _, r := range m.recipes {
		if !arg.IncludeHidden.Bool && r.VisibilityStatus != "published" {
			continue
		}
		if arg.CategoryID.Valid && r.CategoryID != uuid.UUID(arg.CategoryID.Bytes) {
			continue
		}
		if arg.MaxTime.Valid && r.CookTimeMinutes > arg.MaxTime.Int32 {
			continue
		}
		if arg.Q.Valid && arg.Q.String != "" && !strings.Contains(strings.ToLower(r.Title+r.Description), strings.ToLower(arg.Q.String)) {
			continue
		}
		out = append(out, r)
	}
	return out, nil
}
func (m *memStore) CountRecipesFiltered(ctx context.Context, arg db.CountRecipesFilteredParams) (int64, error) {
	recs, _ := m.ListRecipesFiltered(ctx, db.ListRecipesFilteredParams{
		IncludeHidden: arg.IncludeHidden, CategoryID: arg.CategoryID, MaxTime: arg.MaxTime, Q: arg.Q, Limit: 100, Offset: 0,
	})
	return int64(len(recs)), nil
}
func (m *memStore) GetRecipeByID(_ context.Context, id uuid.UUID) (db.Recipe, error) {
	r, ok := m.recipes[id]
	if !ok {
		return db.Recipe{}, pgx.ErrNoRows
	}
	return r, nil
}
func (m *memStore) ListRecipesByAuthor(_ context.Context, authorID uuid.UUID) ([]db.Recipe, error) {
	var out []db.Recipe
	for _, r := range m.recipes {
		if r.AuthorID == authorID {
			out = append(out, r)
		}
	}
	return out, nil
}
func (m *memStore) CreateRecipe(_ context.Context, arg db.CreateRecipeParams) (db.Recipe, error) {
	r := db.Recipe{
		ID: arg.ID, AuthorID: arg.AuthorID, CategoryID: arg.CategoryID, Title: arg.Title,
		Description: arg.Description, Servings: arg.Servings, CookTimeMinutes: arg.CookTimeMinutes,
		ImageUrl: arg.ImageUrl, VisibilityStatus: arg.VisibilityStatus, CreatedAt: time.Now(),
	}
	m.recipes[r.ID] = r
	return r, nil
}
func (m *memStore) UpdateRecipe(_ context.Context, arg db.UpdateRecipeParams) (db.Recipe, error) {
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
func (m *memStore) SetRecipeVisibility(_ context.Context, arg db.SetRecipeVisibilityParams) (db.Recipe, error) {
	r, ok := m.recipes[arg.ID]
	if !ok {
		return db.Recipe{}, pgx.ErrNoRows
	}
	r.VisibilityStatus = arg.VisibilityStatus
	m.recipes[arg.ID] = r
	return r, nil
}
func (m *memStore) SetRecipeModeration(_ context.Context, arg db.SetRecipeModerationParams) (db.Recipe, error) {
	r, ok := m.recipes[arg.ID]
	if !ok {
		return db.Recipe{}, pgx.ErrNoRows
	}
	r.VisibilityStatus = arg.VisibilityStatus
	r.ModerationNote = arg.ModerationNote
	m.recipes[arg.ID] = r
	return r, nil
}
func (m *memStore) ListPendingRecipes(_ context.Context) ([]db.Recipe, error) {
	var out []db.Recipe
	for _, r := range m.recipes {
		if r.VisibilityStatus == "pending" {
			out = append(out, r)
		}
	}
	return out, nil
}
func (m *memStore) DeleteRecipe(_ context.Context, id uuid.UUID) error {
	delete(m.recipes, id)
	return nil
}
func (m *memStore) ListIngredientsByRecipe(_ context.Context, id uuid.UUID) ([]db.RecipeIngredient, error) {
	return m.ingredients[id], nil
}
func (m *memStore) CreateIngredient(_ context.Context, arg db.CreateIngredientParams) (db.RecipeIngredient, error) {
	i := db.RecipeIngredient(arg)
	m.ingredients[arg.RecipeID] = append(m.ingredients[arg.RecipeID], i)
	return i, nil
}
func (m *memStore) DeleteIngredientsByRecipe(_ context.Context, id uuid.UUID) error {
	delete(m.ingredients, id)
	return nil
}
func (m *memStore) ListStepsByRecipe(_ context.Context, id uuid.UUID) ([]db.RecipeStep, error) {
	return m.steps[id], nil
}
func (m *memStore) CreateStep(_ context.Context, arg db.CreateStepParams) (db.RecipeStep, error) {
	s := db.RecipeStep(arg)
	m.steps[arg.RecipeID] = append(m.steps[arg.RecipeID], s)
	return s, nil
}
func (m *memStore) DeleteStepsByRecipe(_ context.Context, id uuid.UUID) error {
	delete(m.steps, id)
	return nil
}
func (m *memStore) ListFavoriteRecipeIDsByUser(_ context.Context, userID uuid.UUID) ([]uuid.UUID, error) {
	var out []uuid.UUID
	for rid, ok := range m.favorites[userID] {
		if ok {
			out = append(out, rid)
		}
	}
	return out, nil
}
func (m *memStore) ListFavoritesByUser(_ context.Context, userID uuid.UUID) ([]db.ListFavoritesByUserRow, error) {
	var out []db.ListFavoritesByUserRow
	for rid, ok := range m.favorites[userID] {
		if ok {
			out = append(out, db.ListFavoritesByUserRow{RecipeID: rid, CreatedAt: time.Now()})
		}
	}
	return out, nil
}
func (m *memStore) IsFavorited(_ context.Context, arg db.IsFavoritedParams) (bool, error) {
	return m.favorites[arg.UserID][arg.RecipeID], nil
}
func (m *memStore) AddFavorite(_ context.Context, arg db.AddFavoriteParams) error {
	if m.favorites[arg.UserID] == nil {
		m.favorites[arg.UserID] = make(map[uuid.UUID]bool)
	}
	m.favorites[arg.UserID][arg.RecipeID] = true
	return nil
}
func (m *memStore) RemoveFavorite(_ context.Context, arg db.RemoveFavoriteParams) error {
	if m.favorites[arg.UserID] != nil {
		delete(m.favorites[arg.UserID], arg.RecipeID)
	}
	return nil
}
func (m *memStore) RemoveAllFavoritesForRecipe(_ context.Context, recipeID uuid.UUID) error {
	for uid := range m.favorites {
		delete(m.favorites[uid], recipeID)
	}
	return nil
}
func (m *memStore) ListReviewsByRecipe(_ context.Context, arg db.ListReviewsByRecipeParams) ([]db.Review, error) {
	var out []db.Review
	for _, r := range m.reviews {
		if r.RecipeID == arg.RecipeID && (arg.IncludeHidden.Bool || r.Status == "visible") {
			out = append(out, r)
		}
	}
	return out, nil
}
func (m *memStore) GetReviewByID(_ context.Context, id uuid.UUID) (db.Review, error) {
	r, ok := m.reviews[id]
	if !ok {
		return db.Review{}, pgx.ErrNoRows
	}
	return r, nil
}
func (m *memStore) CreateReview(_ context.Context, arg db.CreateReviewParams) (db.Review, error) {
	r := db.Review{ID: arg.ID, RecipeID: arg.RecipeID, UserID: arg.UserID, Rating: arg.Rating, Comment: arg.Comment, Status: "visible", CreatedAt: time.Now()}
	m.reviews[r.ID] = r
	return r, nil
}
func (m *memStore) DeleteReview(_ context.Context, id uuid.UUID) error {
	delete(m.reviews, id)
	return nil
}
func (m *memStore) SetReviewStatus(_ context.Context, arg db.SetReviewStatusParams) (db.Review, error) {
	r, ok := m.reviews[arg.ID]
	if !ok {
		return db.Review{}, pgx.ErrNoRows
	}
	r.Status = arg.Status
	m.reviews[arg.ID] = r
	return r, nil
}
func (m *memStore) RemoveAllReviewsForRecipe(_ context.Context, recipeID uuid.UUID) error {
	for id, r := range m.reviews {
		if r.RecipeID == recipeID {
			delete(m.reviews, id)
		}
	}
	return nil
}
func (m *memStore) GetRecipeRatingStats(_ context.Context, recipeID uuid.UUID) (db.GetRecipeRatingStatsRow, error) {
	var sum, count int
	for _, r := range m.reviews {
		if r.RecipeID == recipeID && r.Status == "visible" {
			sum += int(r.Rating)
			count++
		}
	}
	if count == 0 {
		return db.GetRecipeRatingStatsRow{}, nil
	}
	return db.GetRecipeRatingStatsRow{AvgRating: float64(sum) / float64(count), ReviewCount: int32(count)}, nil
}
func (m *memStore) CreateReport(_ context.Context, arg db.CreateReportParams) (db.Report, error) {
	for _, existing := range m.reports {
		if existing.ReporterID == arg.ReporterID && existing.TargetType == arg.TargetType && existing.TargetID == arg.TargetID && existing.Status == "pending" {
			return db.Report{}, &pgconn.PgError{Code: "23505", ConstraintName: "uq_reports_pending_user_target"}
		}
	}
	r := db.Report{ID: arg.ID, ReporterID: arg.ReporterID, TargetID: arg.TargetID, TargetType: arg.TargetType, Reason: arg.Reason, Status: "pending", CreatedAt: time.Now()}
	m.reports[r.ID] = r
	return r, nil
}
func (m *memStore) ListReports(_ context.Context) ([]db.Report, error) {
	var out []db.Report
	for _, r := range m.reports {
		out = append(out, r)
	}
	return out, nil
}
func (m *memStore) GetReportByID(_ context.Context, id uuid.UUID) (db.Report, error) {
	r, ok := m.reports[id]
	if !ok {
		return db.Report{}, pgx.ErrNoRows
	}
	return r, nil
}
func (m *memStore) UpdateReportStatus(_ context.Context, arg db.UpdateReportStatusParams) (db.Report, error) {
	r, ok := m.reports[arg.ID]
	if !ok {
		return db.Report{}, pgx.ErrNoRows
	}
	r.Status = arg.Status
	m.reports[arg.ID] = r
	return r, nil
}
func (m *memStore) ResolvePendingReportsByTarget(_ context.Context, arg db.ResolvePendingReportsByTargetParams) error {
	for id, r := range m.reports {
		if r.TargetType == arg.TargetType && r.TargetID == arg.TargetID && r.Status == "pending" {
			r.Status = arg.Status
			m.reports[id] = r
		}
	}
	return nil
}
func (m *memStore) CreateNotification(_ context.Context, arg db.CreateNotificationParams) (db.Notification, error) {
	n := db.Notification{
		ID: arg.ID, UserID: arg.UserID, RecipeID: arg.RecipeID,
		Type: arg.Type, Title: arg.Title, Message: arg.Message, IsRead: false, CreatedAt: time.Now(),
	}
	m.notifications[n.ID] = n
	return n, nil
}
func (m *memStore) ListNotificationsByUser(_ context.Context, userID uuid.UUID) ([]db.Notification, error) {
	var out []db.Notification
	for _, n := range m.notifications {
		if n.UserID == userID {
			out = append(out, n)
		}
	}
	return out, nil
}
func (m *memStore) CountUnreadNotificationsByUser(_ context.Context, userID uuid.UUID) (int64, error) {
	var c int64
	for _, n := range m.notifications {
		if n.UserID == userID && !n.IsRead {
			c++
		}
	}
	return c, nil
}
func (m *memStore) MarkNotificationRead(_ context.Context, arg db.MarkNotificationReadParams) (db.Notification, error) {
	n, ok := m.notifications[arg.ID]
	if !ok || n.UserID != arg.UserID {
		return db.Notification{}, pgx.ErrNoRows
	}
	n.IsRead = true
	m.notifications[arg.ID] = n
	return n, nil
}
func (m *memStore) MarkAllNotificationsRead(_ context.Context, userID uuid.UUID) error {
	for id, n := range m.notifications {
		if n.UserID == userID {
			n.IsRead = true
			m.notifications[id] = n
		}
	}
	return nil
}

func newTestCoord() (*syncs.Coordinator, *auth.User, *auth.User, *auth.User) {
	ms := newMemStore()
	coord := syncs.NewCoordinator(
		auth.NewService(ms), category.NewService(ms), recipe.NewService(ms),
		favorite.NewService(ms), review.NewService(ms), moderation.NewService(ms),
		notification.NewService(ms),
	)
	ctx := context.Background()
	adminRes, _ := coord.Auth.Register(ctx, "Admin", "admin@syncs.id", "Password123!")
	adminUser, _ := coord.Auth.UpdateUserRole(ctx, adminRes.User.ID, auth.RoleAdmin)
	sariRes, _ := coord.Auth.Register(ctx, "Sari", "sari@syncs.id", "Password123!")
	budiRes, _ := coord.Auth.Register(ctx, "Budi", "budi@syncs.id", "Password123!")
	return coord, &adminUser, &sariRes.User, &budiRes.User
}

func TestSyncsCoordinator(t *testing.T) {
	ctx := context.Background()
	coord, admin, sari, budi := newTestCoord()

	t.Run("Category_and_User_guards", func(t *testing.T) {
		if _, err := coord.CreateCategory(ctx, nil, "Cat", "Desc"); err != shared.ErrUnauthorized {
			t.Fatalf("got %v, want ErrUnauthorized", err)
		}
		if _, err := coord.CreateCategory(ctx, sari, "Cat", "Desc"); err != shared.ErrForbidden {
			t.Fatalf("got %v, want ErrForbidden", err)
		}
		cat, err := coord.CreateCategory(ctx, admin, "Menu Kos", "Hemat")
		if err != nil {
			t.Fatalf("create cat: %v", err)
		}
		if _, err := coord.UpdateCategory(ctx, sari, cat.ID, "X", "Y"); err != shared.ErrForbidden {
			t.Fatalf("want ErrForbidden, got %v", err)
		}
		if _, err := coord.UpdateCategory(ctx, admin, cat.ID, "Menu Kos Baru", "Hemat banget"); err != nil {
			t.Fatalf("update cat: %v", err)
		}
		if _, err := coord.ListUsers(ctx, sari); err != shared.ErrForbidden {
			t.Fatalf("want ErrForbidden")
		}
		if users, err := coord.ListUsers(ctx, admin); err != nil || len(users) != 3 {
			t.Fatalf("expected 3 users, got %d (%v)", len(users), err)
		}
		if _, err := coord.UpdateUserRole(ctx, sari, budi.ID, auth.RoleAdmin); err != shared.ErrForbidden {
			t.Fatalf("want ErrForbidden")
		}
		if _, err := coord.UpdateUserRole(ctx, admin, budi.ID, auth.RoleMember); err != nil {
			t.Fatalf("update role: %v", err)
		}
		if err := coord.DeleteCategory(ctx, sari, cat.ID); err != shared.ErrForbidden {
			t.Fatalf("want ErrForbidden")
		}
		if err := coord.DeleteCategory(ctx, admin, cat.ID); err != nil {
			t.Fatalf("delete cat: %v", err)
		}
	})

	t.Run("Recipe_ownership_enrichment_and_cascade_cleanup", func(t *testing.T) {
		cat, _ := coord.CreateCategory(ctx, admin, "Sayuran", "Tumisan")
		in := recipe.RecipeInput{
			Title: "Tumis Kangkung", Description: "Enak banget dan cepat.", CategoryID: cat.ID,
			Servings: 2, CookTimeMinutes: 10,
			Ingredients: []recipe.IngredientInput{{Qty: 1, Unit: "ikat", Name: "kangkung"}},
			Steps:       []recipe.StepInput{{StepNumber: 1, Instruction: "Tumis."}},
		}

		// Visitor cannot create
		if _, err := coord.CreateRecipe(ctx, nil, in); err != shared.ErrUnauthorized {
			t.Fatalf("want ErrUnauthorized")
		}
		// Non-existent category rejected
		badIn := in
		badIn.CategoryID = uuid.New()
		if _, err := coord.CreateRecipe(ctx, sari, badIn); err != shared.ErrValidation {
			t.Fatalf("want ErrValidation for missing category, got %v", err)
		}

		rec, err := coord.CreateRecipe(ctx, sari, in)
		if err != nil || rec.AuthorName != "Sari" || rec.CategoryName != "Sayuran" {
			t.Fatalf("create enriched recipe failed: %+v (%v)", rec, err)
		}
		if rec.VisibilityStatus != recipe.VisibilityPending {
			t.Fatalf("expected member recipe to start as pending, got %s", rec.VisibilityStatus)
		}
		if pending, err := coord.ListPendingRecipes(ctx, admin); err != nil || len(pending) != 1 {
			t.Fatalf("expected 1 pending recipe, got %d (%v)", len(pending), err)
		}
		if adminNotifs, adminUnread, err := coord.ListMyNotifications(ctx, admin); err != nil || len(adminNotifs) != 1 || adminUnread != 1 || adminNotifs[0].Type != notification.TypeRecipePending {
			t.Fatalf("expected 1 unread recipe_pending notification for admin, got len=%d unread=%d err=%v", len(adminNotifs), adminUnread, err)
		}
		// Admin approves so recipe becomes published and member gets notification
		approved, err := coord.ModerateRecipe(ctx, admin, rec.ID, "approve", "")
		if err != nil || approved.VisibilityStatus != recipe.VisibilityPublished {
			t.Fatalf("moderate approve failed: %+v (%v)", approved, err)
		}
		if notifs, unread, err := coord.ListMyNotifications(ctx, sari); err != nil || len(notifs) != 2 || unread != 2 {
			t.Fatalf("expected 2 unread notifications for Sari, got len=%d unread=%d err=%v", len(notifs), unread, err)
		}

		// Budi cannot update or delete Sari's recipe
		if _, err := coord.UpdateRecipe(ctx, budi, rec.ID, in); err != shared.ErrForbidden {
			t.Fatalf("want ErrForbidden, got %v", err)
		}
		if err := coord.DeleteRecipe(ctx, budi, rec.ID); err != shared.ErrForbidden {
			t.Fatalf("want ErrForbidden, got %v", err)
		}

		// Favorite + Review + Search + Mine
		if fav, err := coord.ToggleFavorite(ctx, budi, rec.ID); err != nil || !fav {
			t.Fatalf("toggle fav failed: %v", err)
		}
		if favs, err := coord.ListFavorites(ctx, budi); err != nil || len(favs) != 1 {
			t.Fatalf("list favs failed: %d (%v)", len(favs), err)
		}
		rv, err := coord.AddReview(ctx, budi, rec.ID, 5, "Mantap sekali!")
		if err != nil || rv.UserName != "Budi" {
			t.Fatalf("add review failed: %+v (%v)", rv, err)
		}
		if ownerNotifs, _, err := coord.ListMyNotifications(ctx, sari); err != nil {
			t.Fatalf("list sari notifs failed: %v", err)
		} else {
			foundReviewed := false
			for _, n := range ownerNotifs {
				if n.Type == notification.TypeRecipeReviewed && n.RecipeID != nil && *n.RecipeID == rec.ID && strings.Contains(n.Message, "Budi") {
					foundReviewed = true
					break
				}
			}
			if !foundReviewed {
				t.Fatalf("expected recipe_reviewed notification for owner sari, got %+v", ownerNotifs)
			}
		}
		if mine, err := coord.ListMyRecipes(ctx, sari); err != nil || len(mine) != 1 {
			t.Fatalf("list mine failed: %d (%v)", len(mine), err)
		}
		if list, total, err := coord.SearchRecipes(ctx, recipe.SearchQuery{Q: "Kangkung"}); err != nil || total != 1 || len(list) != 1 {
			t.Fatalf("search failed: total=%d err=%v", total, err)
		}

		// Moderation hide review & recipe
		repRev, err := coord.SubmitReport(ctx, sari, rv.ID, moderation.TargetReview, "Spam review")
		if err != nil {
			t.Fatalf("submit review report: %v", err)
		}
		if adminNotifs, _, err := coord.ListMyNotifications(ctx, admin); err != nil {
			t.Fatalf("list admin notifs failed: %v", err)
		} else {
			foundReviewReport := false
			for _, n := range adminNotifs {
				if n.Type == notification.TypeReviewReported && n.RecipeID != nil && *n.RecipeID == rec.ID {
					foundReviewReport = true
					break
				}
			}
			if !foundReviewReport {
				t.Fatalf("expected review_reported notification for admin with recipeID %s, got %+v", rec.ID, adminNotifs)
			}
		}
		if _, err := coord.ListReports(ctx, sari); err != shared.ErrForbidden {
			t.Fatalf("want ErrForbidden")
		}
		if _, err := coord.ResolveReport(ctx, admin, repRev.ID, moderation.ActionHide); err != nil {
			t.Fatalf("resolve report: %v", err)
		}
		if revs, _ := coord.ListReviews(ctx, rec.ID); len(revs) != 0 {
			t.Fatalf("expected hidden review excluded")
		}

		// Hide recipe -> visitor gets ErrNotFound, admin/author still sees it
		if _, err := coord.SetRecipeVisibility(ctx, admin, rec.ID, recipe.VisibilityHidden); err != nil {
			t.Fatalf("set visibility: %v", err)
		}
		if _, err := coord.GetRecipeDetail(ctx, nil, rec.ID); err != shared.ErrNotFound {
			t.Fatalf("visitor should get ErrNotFound on hidden recipe, got %v", err)
		}
		if _, err := coord.GetRecipeDetail(ctx, sari, rec.ID); err != nil {
			t.Fatalf("author should still see hidden recipe: %v", err)
		}

		// Delete review ownership check + recipe cascade cleanup
		_, _ = coord.SetRecipeVisibility(ctx, admin, rec.ID, recipe.VisibilityPublished)
		if _, err := coord.AddReview(ctx, sari, rec.ID, 4, "Oke punya"); err != shared.ErrForbidden {
			t.Fatalf("recipe author should not review own recipe, got %v", err)
		}
		rv3, _ := coord.AddReview(ctx, budi, rec.ID, 4, "Budi review")
		if _, err := coord.SubmitReport(ctx, budi, rv3.ID, moderation.TargetReview, "Lapor komen sendiri"); err != shared.ErrForbidden {
			t.Fatalf("review author should not report own review, got %v", err)
		}
		if err := coord.DeleteReview(ctx, sari, rv3.ID); err != shared.ErrForbidden {
			t.Fatalf("sari should not delete budi review, got %v", err)
		}
		if err := coord.DeleteReview(ctx, admin, rv3.ID); err != nil {
			t.Fatalf("admin should delete review: %v", err)
		}
		if err := coord.DeleteRecipe(ctx, sari, rec.ID); err != nil {
			t.Fatalf("delete recipe: %v", err)
		}
		if favs, _ := coord.ListFavorites(ctx, budi); len(favs) != 0 {
			t.Fatalf("expected cascade favorite removal, got %d", len(favs))
		}
		if err := coord.RemoveFavorite(ctx, budi, rec.ID); err != nil {
			t.Fatalf("remove fav: %v", err)
		}
	})

	t.Run("Additional_error_paths_and_recipe_moderation", func(t *testing.T) {
		cat, _ := coord.CreateCategory(ctx, admin, "Gorengan", "Renyah")
		in := recipe.RecipeInput{
			Title: "Tahu Crispy", Description: "Tahu goreng renyah hemat.", CategoryID: cat.ID,
			Servings: 2, CookTimeMinutes: 15,
			Ingredients: []recipe.IngredientInput{{Qty: 1, Unit: "buah", Name: "tahu"}},
			Steps:       []recipe.StepInput{{StepNumber: 1, Instruction: "Goreng."}},
		}
		rec, _ := coord.CreateRecipe(ctx, sari, in)

		// Author updates own recipe + invalid category check
		if _, err := coord.UpdateRecipe(ctx, sari, rec.ID, in); err != nil {
			t.Fatalf("author update: %v", err)
		}
		badCat := in
		badCat.CategoryID = uuid.New()
		if _, err := coord.UpdateRecipe(ctx, sari, rec.ID, badCat); err != shared.ErrValidation {
			t.Fatalf("want ErrValidation, got %v", err)
		}
		if _, err := coord.UpdateRecipe(ctx, sari, uuid.New(), in); err != shared.ErrNotFound {
			t.Fatalf("want ErrNotFound, got %v", err)
		}
		if err := coord.DeleteRecipe(ctx, sari, uuid.New()); err != shared.ErrNotFound {
			t.Fatalf("want ErrNotFound, got %v", err)
		}

		// Auth nil guards
		if _, err := coord.ListMyRecipes(ctx, nil); err != shared.ErrUnauthorized {
			t.Fatalf("want ErrUnauthorized")
		}
		if _, err := coord.ListFavorites(ctx, nil); err != shared.ErrUnauthorized {
			t.Fatalf("want ErrUnauthorized")
		}
		if _, err := coord.ToggleFavorite(ctx, nil, rec.ID); err != shared.ErrUnauthorized {
			t.Fatalf("want ErrUnauthorized")
		}
		if _, err := coord.ToggleFavorite(ctx, sari, uuid.New()); err != shared.ErrNotFound {
			t.Fatalf("want ErrNotFound")
		}
		if err := coord.RemoveFavorite(ctx, nil, rec.ID); err != shared.ErrUnauthorized {
			t.Fatalf("want ErrUnauthorized")
		}
		if _, err := coord.AddReview(ctx, nil, rec.ID, 5, "Bagus"); err != shared.ErrUnauthorized {
			t.Fatalf("want ErrUnauthorized")
		}
		if _, err := coord.AddReview(ctx, sari, uuid.New(), 5, "Bagus"); err != shared.ErrNotFound {
			t.Fatalf("want ErrNotFound")
		}
		if err := coord.DeleteReview(ctx, nil, uuid.New()); err != shared.ErrUnauthorized {
			t.Fatalf("want ErrUnauthorized")
		}
		if err := coord.DeleteReview(ctx, sari, uuid.New()); err != shared.ErrNotFound {
			t.Fatalf("want ErrNotFound")
		}

		// Submit report validation + recipe hide via moderation
		if _, err := coord.SubmitReport(ctx, nil, rec.ID, moderation.TargetRecipe, "Spam"); err != shared.ErrUnauthorized {
			t.Fatalf("want ErrUnauthorized")
		}
		if _, err := coord.SubmitReport(ctx, sari, uuid.New(), moderation.TargetRecipe, "Missing"); err != shared.ErrNotFound {
			t.Fatalf("want ErrNotFound")
		}
		if _, err := coord.SubmitReport(ctx, sari, uuid.New(), moderation.TargetReview, "Missing"); err != shared.ErrNotFound {
			t.Fatalf("want ErrNotFound")
		}
		if _, err := coord.SubmitReport(ctx, sari, rec.ID, moderation.TargetType("other"), "Invalid"); err != shared.ErrValidation {
			t.Fatalf("want ErrValidation")
		}
		if _, err := coord.SubmitReport(ctx, sari, rec.ID, moderation.TargetRecipe, "Lapor resep sendiri."); err != shared.ErrForbidden {
			t.Fatalf("want ErrForbidden when recipe author reports own recipe")
		}
		_, _ = coord.ModerateRecipe(ctx, admin, rec.ID, "approve", "")
		repRec, err := coord.SubmitReport(ctx, budi, rec.ID, moderation.TargetRecipe, "Takaran salah.")
		if err != nil {
			t.Fatalf("submit recipe report failed: %v", err)
		}
		if adminNotifs, _, err := coord.ListMyNotifications(ctx, admin); err != nil {
			t.Fatalf("list admin notifs failed: %v", err)
		} else {
			foundRecipeReport := false
			for _, n := range adminNotifs {
				if n.Type == notification.TypeRecipeReported && n.RecipeID != nil && *n.RecipeID == rec.ID {
					foundRecipeReport = true
					break
				}
			}
			if !foundRecipeReport {
				t.Fatalf("expected recipe_reported notification for admin with recipeID %s, got %+v", rec.ID, adminNotifs)
			}
		}
		// Reject then member edits to resubmit -> admin gets resubmission notification
		_, _ = coord.ModerateRecipe(ctx, admin, rec.ID, "reject", "Kurang lengkap")
		if _, err := coord.UpdateRecipe(ctx, sari, rec.ID, in); err != nil {
			t.Fatalf("resubmit update failed: %v", err)
		}
		if adminNotifs, _, err := coord.ListMyNotifications(ctx, admin); err != nil {
			t.Fatalf("list admin notifs failed: %v", err)
		} else {
			resubmitCount := 0
			for _, n := range adminNotifs {
				if n.Type == notification.TypeRecipePending && n.Title == "Pengajuan Ulang Resep" {
					resubmitCount++
				}
			}
			if resubmitCount == 0 {
				t.Fatalf("expected resubmission notification for admin, got %+v", adminNotifs)
			}
		}
		if reps, err := coord.ListReports(ctx, admin); err != nil || len(reps) == 0 {
			t.Fatalf("list reports failed: %v", err)
		}
		if _, err := coord.ResolveReport(ctx, sari, repRec.ID, moderation.ActionHide); err != shared.ErrForbidden {
			t.Fatalf("want ErrForbidden")
		}
		if _, err := coord.ResolveReport(ctx, admin, repRec.ID, moderation.ActionHide); err != nil {
			t.Fatalf("resolve recipe hide: %v", err)
		}
	})

	t.Run("Duplicate_pending_recipes_and_single_click_moderation", func(t *testing.T) {
		localCoord, localAdmin, localSari, _ := newTestCoord()
		cat, _ := localCoord.CreateCategory(ctx, localAdmin, "Cepat", "Praktis")
		in := recipe.RecipeInput{
			Title: "Telur Dadar Spesial", Description: "Telur dadar renyah ala kos.", CategoryID: cat.ID,
			Servings: 2, CookTimeMinutes: 10,
			Ingredients: []recipe.IngredientInput{{Qty: 2, Unit: "butir", Name: "telur"}},
			Steps:       []recipe.StepInput{{StepNumber: 1, Instruction: "Kocok dan goreng."}},
		}

		// Calling CreateRecipe twice with identical pending submission is idempotent.
		r1, err := localCoord.CreateRecipe(ctx, localSari, in)
		if err != nil {
			t.Fatalf("first create: %v", err)
		}
		r2, err := localCoord.CreateRecipe(ctx, localSari, in)
		if err != nil {
			t.Fatalf("second create: %v", err)
		}
		if r1.ID != r2.ID {
			t.Fatalf("expected idempotent CreateRecipe to return same ID, got %s vs %s", r1.ID, r2.ID)
		}

		// Simulate pre-existing duplicate pending recipe in store.
		dupIn := in
		dupIn.InitialStatus = recipe.VisibilityPending
		if _, err := localCoord.Recipe.CreateRecipe(ctx, localSari.ID, dupIn); err != nil {
			t.Fatalf("seed duplicate pending recipe: %v", err)
		}

		pending, err := localCoord.ListPendingRecipes(ctx, localAdmin)
		if err != nil || len(pending) != 1 {
			t.Fatalf("expected deduplicated pending list of length 1, got %d (%v)", len(pending), err)
		}

		// Single approve clears all pending duplicates and approves once.
		approved, err := localCoord.ModerateRecipe(ctx, localAdmin, r1.ID, "approve", "")
		if err != nil || approved.VisibilityStatus != recipe.VisibilityPublished {
			t.Fatalf("approve failed: %+v (%v)", approved, err)
		}
		// Second approve call on same ID is idempotent and does not duplicate notification.
		if _, err := localCoord.ModerateRecipe(ctx, localAdmin, r1.ID, "approve", ""); err != nil {
			t.Fatalf("idempotent second approve failed: %v", err)
		}

		if remainingPending, err := localCoord.ListPendingRecipes(ctx, localAdmin); err != nil || len(remainingPending) != 0 {
			t.Fatalf("expected 0 pending recipes after single approve, got %d (%v)", len(remainingPending), err)
		}
		if mine, err := localCoord.ListMyRecipes(ctx, localSari); err != nil || len(mine) != 1 {
			t.Fatalf("expected 1 recipe remaining for author after duplicate cleanup, got %d (%v)", len(mine), err)
		}
		notifs, _, err := localCoord.ListMyNotifications(ctx, localSari)
		if err != nil {
			t.Fatalf("list sari notifs: %v", err)
		}
		approvedNotifCount := 0
		for _, n := range notifs {
			if n.Type == notification.TypeRecipeApproved {
				approvedNotifCount++
			}
		}
		if approvedNotifCount != 1 {
			t.Fatalf("expected exactly 1 recipe_approved notification, got %d", approvedNotifCount)
		}
	})
}

func TestSecurityAndDomainInvariants(t *testing.T) {
	ctx := context.Background()
	store := newMemStore()
	authSvc := auth.NewService(store)
	catSvc := category.NewService(store)
	recSvc := recipe.NewService(store)
	favSvc := favorite.NewService(store)
	revSvc := review.NewService(store)
	modSvc := moderation.NewService(store)
	notifSvc := notification.NewService(store)
	coord := syncs.NewCoordinator(authSvc, catSvc, recSvc, favSvc, revSvc, modSvc, notifSvc)

	adminRes, _ := authSvc.Register(ctx, "Admin", "admin-inv@resepku.id", "Password123!")
	_, _ = authSvc.UpdateUserRole(ctx, adminRes.User.ID, auth.RoleAdmin)
	admin := &auth.User{ID: adminRes.User.ID, Name: "Admin", Email: adminRes.User.Email, Role: auth.RoleAdmin}

	authorRes, _ := authSvc.Register(ctx, "Author", "author-inv@resepku.id", "Password123!")
	author := &authorRes.User

	otherRes, _ := authSvc.Register(ctx, "Other", "other-inv@resepku.id", "Password123!")
	other := &otherRes.User

	thirdRes, _ := authSvc.Register(ctx, "Third", "third-inv@resepku.id", "Password123!")
	third := &thirdRes.User

	cat, err := coord.CreateCategory(ctx, admin, "Sarapan", "Menu pagi")
	if err != nil {
		t.Fatalf("create category: %v", err)
	}

	recIn := recipe.RecipeInput{
		Title:           "Nasi Goreng Spesial",
		Description:     "Resep nasi goreng gurih dan cepat.",
		CategoryID:      cat.ID,
		Servings:        2,
		CookTimeMinutes: 15,
		Ingredients:     []recipe.IngredientInput{{Qty: 1, Unit: "piring", Name: "Nasi"}},
		Steps:           []recipe.StepInput{{StepNumber: 1, Instruction: "Tumis bumbu dan nasi."}},
	}
	pendingRec, err := coord.CreateRecipe(ctx, author, recIn)
	if err != nil {
		t.Fatalf("create pending recipe: %v", err)
	}

	// Non-published (pending) recipe cannot be reported, reviewed, or favorited
	if _, err := coord.SubmitReport(ctx, other, pendingRec.ID, moderation.TargetRecipe, "Belum terbit."); err != shared.ErrNotFound {
		t.Fatalf("expected ErrNotFound reporting pending recipe, got %v", err)
	}
	if _, err := coord.AddReview(ctx, other, pendingRec.ID, 5, "Belum terbit."); err != shared.ErrNotFound {
		t.Fatalf("expected ErrNotFound reviewing pending recipe, got %v", err)
	}
	if _, err := coord.ToggleFavorite(ctx, other, pendingRec.ID); err != shared.ErrNotFound {
		t.Fatalf("expected ErrNotFound favoriting pending recipe, got %v", err)
	}

	// Category deletion is blocked when recipes reference it
	if err := coord.DeleteCategory(ctx, admin, cat.ID); err != shared.ErrConflict {
		t.Fatalf("expected ErrConflict deleting category in use, got %v", err)
	}

	// Publish recipe
	pubRec, err := coord.ModerateRecipe(ctx, admin, pendingRec.ID, "approve", "")
	if err != nil {
		t.Fatalf("approve recipe: %v", err)
	}

	// Self-reporting and self-favoriting a published recipe return ErrForbidden
	if _, err := coord.SubmitReport(ctx, author, pubRec.ID, moderation.TargetRecipe, "Lapor resep sendiri."); err != shared.ErrForbidden {
		t.Fatalf("expected ErrForbidden on self-report, got %v", err)
	}
	if _, err := coord.ToggleFavorite(ctx, author, pubRec.ID); err != shared.ErrForbidden {
		t.Fatalf("expected ErrForbidden on self-favorite, got %v", err)
	}

	// Duplicate pending report by same user on same target is rejected; after dismiss, reporting again succeeds
	rep1, err := coord.SubmitReport(ctx, other, pubRec.ID, moderation.TargetRecipe, "Konten duplikat.")
	if err != nil {
		t.Fatalf("submit first report: %v", err)
	}
	if _, err := coord.SubmitReport(ctx, other, pubRec.ID, moderation.TargetRecipe, "Laporan ganda."); err != shared.ErrConflict {
		t.Fatalf("expected ErrConflict on duplicate pending report, got %v", err)
	}
	if _, err := coord.ResolveReport(ctx, admin, rep1.ID, moderation.ActionDismiss); err != nil {
		t.Fatalf("dismiss first report: %v", err)
	}
	// Re-resolving an already dismissed report is rejected
	if _, err := coord.ResolveReport(ctx, admin, rep1.ID, moderation.ActionHide); err != shared.ErrConflict {
		t.Fatalf("expected ErrConflict re-resolving dismissed report, got %v", err)
	}

	// Two users report the same recipe -> hiding via one report resolves sibling pending reports too
	rep2, err := coord.SubmitReport(ctx, other, pubRec.ID, moderation.TargetRecipe, "Melanggar aturan lagi.")
	if err != nil {
		t.Fatalf("submit report after dismiss: %v", err)
	}
	rep3, err := coord.SubmitReport(ctx, third, pubRec.ID, moderation.TargetRecipe, "Saya juga lapor.")
	if err != nil {
		t.Fatalf("submit sibling report: %v", err)
	}
	if _, err := coord.ResolveReport(ctx, admin, rep2.ID, moderation.ActionHide); err != nil {
		t.Fatalf("resolve hide: %v", err)
	}
	if gotRep3, err := modSvc.GetReport(ctx, rep3.ID); err != nil || gotRep3.Status != moderation.StatusResolvedHidden {
		t.Fatalf("expected sibling report %s to be resolved_hidden, got %+v (%v)", rep3.ID, gotRep3, err)
	}
	if _, err := coord.ResolveReport(ctx, admin, rep2.ID, moderation.ActionDismiss); err != shared.ErrConflict {
		t.Fatalf("expected ErrConflict re-resolving resolved_hidden report, got %v", err)
	}

	// Hidden recipe cannot be reported, reviewed, or favorited, and non-admin author cannot un-hide or edit it
	if _, err := coord.SubmitReport(ctx, other, pubRec.ID, moderation.TargetRecipe, "Sudah tersembunyi."); err != shared.ErrNotFound {
		t.Fatalf("expected ErrNotFound reporting hidden recipe, got %v", err)
	}
	if _, err := coord.AddReview(ctx, other, pubRec.ID, 4, "Sudah tersembunyi."); err != shared.ErrNotFound {
		t.Fatalf("expected ErrNotFound reviewing hidden recipe, got %v", err)
	}
	if _, err := coord.ToggleFavorite(ctx, other, pubRec.ID); err != shared.ErrNotFound {
		t.Fatalf("expected ErrNotFound favoriting hidden recipe, got %v", err)
	}
	if _, err := coord.SetRecipeVisibility(ctx, author, pubRec.ID, recipe.VisibilityPublished); err != shared.ErrForbidden {
		t.Fatalf("expected ErrForbidden when author tries SetRecipeVisibility, got %v", err)
	}
	if _, err := coord.UpdateRecipe(ctx, author, pubRec.ID, recIn); err != shared.ErrForbidden {
		t.Fatalf("expected ErrForbidden when author tries UpdateRecipe on hidden recipe, got %v", err)
	}

	// Deleting a review dismisses any pending reports targeting that review
	_, _ = coord.SetRecipeVisibility(ctx, admin, pubRec.ID, recipe.VisibilityPublished)
	rev, err := coord.AddReview(ctx, other, pubRec.ID, 5, "Enak sekali!")
	if err != nil {
		t.Fatalf("add review: %v", err)
	}
	revRep, err := coord.SubmitReport(ctx, third, rev.ID, moderation.TargetReview, "Ulasan spam.")
	if err != nil {
		t.Fatalf("report review: %v", err)
	}
	if err := coord.DeleteReview(ctx, other, rev.ID); err != nil {
		t.Fatalf("delete review: %v", err)
	}
	if gotRevRep, err := modSvc.GetReport(ctx, revRep.ID); err != nil || gotRevRep.Status != moderation.StatusDismissed {
		t.Fatalf("expected pending review report to be dismissed on review delete, got %+v (%v)", gotRevRep, err)
	}

	// Blocking a user immediately revokes their active session
	if _, err := authSvc.ValidateSession(ctx, otherRes.Token); err != nil {
		t.Fatalf("expected active session before block, got %v", err)
	}
	if _, err := coord.SetUserBlocked(ctx, admin, other.ID, true); err != nil {
		t.Fatalf("block user: %v", err)
	}
	if _, err := authSvc.ValidateSession(ctx, otherRes.Token); err != shared.ErrUnauthorized {
		t.Fatalf("expected ErrUnauthorized after user blocked, got %v", err)
	}
}
