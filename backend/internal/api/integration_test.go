package api_test

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/resepku/backend/internal/api"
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
	"github.com/resepku/backend/migrations"
)

func setupTestServer(t *testing.T) (http.Handler, *syncs.Coordinator, func()) {
	t.Helper()
	shared.LoadEnvFile("../../.env")

	dbURL := os.Getenv("TEST_DATABASE_URL")
	if dbURL == "" {
		t.Fatal("TEST_DATABASE_URL must be set to run integration tests against PostgreSQL")
	}

	ctx := context.Background()
	pool, err := pgxpool.New(ctx, dbURL)
	if err != nil {
		t.Fatalf("failed to connect to TEST_DATABASE_URL: %v", err)
	}
	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		t.Fatalf("failed to ping TEST_DATABASE_URL: %v", err)
	}
	if err := shared.EnsureSchema(ctx, pool, migrations.FS); err != nil {
		pool.Close()
		t.Fatalf("failed to ensure schema on TEST_DATABASE_URL: %v", err)
	}

	// Reset test database state cleanly before running integration suite
	_, err = pool.Exec(ctx, `
		TRUNCATE TABLE notifications, reports, reviews, favorites, recipe_steps, recipe_ingredients, recipes, categories, sessions, users CASCADE
	`)
	if err != nil {
		pool.Close()
		t.Fatalf("failed to truncate test database tables: %v", err)
	}

	q := db.New(pool)
	coord := syncs.NewCoordinator(
		auth.NewService(q),
		category.NewService(q),
		recipe.NewService(q).WithPool(pool),
		favorite.NewService(q),
		review.NewService(q),
		moderation.NewService(q),
		notification.NewService(q),
	)
	return api.NewRouter(coord, "http://localhost:3000", false), coord, pool.Close
}

func doReq(t *testing.T, h http.Handler, method, path string, body any, cookies ...*http.Cookie) *httptest.ResponseRecorder {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		_ = json.NewEncoder(&buf).Encode(body)
	}
	req := httptest.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	for _, c := range cookies {
		req.AddCookie(c)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func TestHTTPIntegration(t *testing.T) {
	h, coord, cleanup := setupTestServer(t)
	defer cleanup()
	ctx := context.Background()

	// Seed an admin directly via auth service & promote
	adminRes, err := coord.Auth.Register(ctx, "Admin", "admin@test.id", "Password123!")
	if err != nil {
		t.Fatalf("seed admin register: %v", err)
	}
	if _, err := coord.Auth.UpdateUserRole(ctx, adminRes.User.ID, auth.RoleAdmin); err != nil {
		t.Fatalf("seed admin role: %v", err)
	}
	adminCookie := &http.Cookie{Name: "resepku_session", Value: adminRes.Token}

	// 1. Healthz + Security Headers
	t.Run("1_Healthz_and_security_headers", func(t *testing.T) {
		res := doReq(t, h, http.MethodGet, "/healthz", nil)
		if res.Code != http.StatusOK {
			t.Fatalf("got %d", res.Code)
		}
		if res.Header().Get("X-Content-Type-Options") != "nosniff" {
			t.Fatalf("missing X-Content-Type-Options: nosniff")
		}
		if res.Header().Get("X-Frame-Options") != "DENY" {
			t.Fatalf("missing X-Frame-Options: DENY")
		}
	})

	// 2. Unauthenticated 401 checks
	t.Run("2_Protected_endpoints_return_401_for_visitor", func(t *testing.T) {
		for _, tc := range []struct {
			method string
			path   string
		}{
			{http.MethodGet, "/api/v1/auth/me"},
			{http.MethodPost, "/api/v1/recipes"},
			{http.MethodGet, "/api/v1/favorites"},
			{http.MethodPost, "/api/v1/reports"},
		} {
			res := doReq(t, h, tc.method, tc.path, map[string]any{})
			if res.Code != http.StatusUnauthorized {
				t.Fatalf("%s %s: got %d, want 401", tc.method, tc.path, res.Code)
			}
		}
	})

	// 3. Register + HttpOnly cookie + Login
	var memberCookie *http.Cookie
	t.Run("3_Register_and_Login_issue_HttpOnly_cookie", func(t *testing.T) {
		res := doReq(t, h, http.MethodPost, "/api/v1/auth/register", map[string]string{
			"name": "Sari Test", "email": "sari@test.id", "password": "Password123!",
		})
		if res.Code != http.StatusCreated {
			t.Fatalf("register got %d: %s", res.Code, res.Body.String())
		}
		for _, c := range res.Result().Cookies() {
			if c.Name == "resepku_session" && c.HttpOnly {
				memberCookie = c
			}
		}
		if memberCookie == nil {
			t.Fatalf("expected HttpOnly resepku_session cookie")
		}
		meRes := doReq(t, h, http.MethodGet, "/api/v1/auth/me", nil, memberCookie)
		if meRes.Code != http.StatusOK {
			t.Fatalf("me got %d", meRes.Code)
		}
	})

	// 4. CSRF Origin header check + Member forbidden 403 on admin endpoints
	t.Run("4_CSRF_Origin_check_and_Member_403_on_admin_routes", func(t *testing.T) {
		// Mismatched Origin on mutating POST must return 403
		req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/logout", nil)
		req.Header.Set("Origin", "https://evil.example.com")
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		if rec.Code != http.StatusForbidden {
			t.Fatalf("expected 403 for mismatched Origin, got %d", rec.Code)
		}

		res := doReq(t, h, http.MethodPost, "/api/v1/categories", map[string]string{
			"name": "Forbidden Cat", "description": "Should fail",
		}, memberCookie)
		if res.Code != http.StatusForbidden {
			t.Fatalf("got %d, want 403", res.Code)
		}
		repRes := doReq(t, h, http.MethodGet, "/api/v1/admin/reports", nil, memberCookie)
		if repRes.Code != http.StatusForbidden {
			t.Fatalf("got %d, want 403", repRes.Code)
		}
	})

	// 5. Admin creates category + public lists it
	var catID string
	t.Run("5_Admin_creates_category_and_public_lists_it", func(t *testing.T) {
		res := doReq(t, h, http.MethodPost, "/api/v1/categories", map[string]string{
			"name": "Menu Anak Kos", "description": "Resep hemat akhir bulan",
		}, adminCookie)
		if res.Code != http.StatusCreated {
			t.Fatalf("got %d: %s", res.Code, res.Body.String())
		}
		var env struct {
			Data category.Category `json:"data"`
		}
		_ = json.Unmarshal(res.Body.Bytes(), &env)
		catID = env.Data.ID.String()

		listRes := doReq(t, h, http.MethodGet, "/api/v1/categories", nil)
		if listRes.Code != http.StatusOK || !strings.Contains(listRes.Body.String(), "Menu Anak Kos") {
			t.Fatalf("expected category in public list")
		}
	})

	// 6. Member creates, edits, and searches recipe
	var recipeID string
	t.Run("6_Member_creates_updates_and_searches_recipe", func(t *testing.T) {
		res := doReq(t, h, http.MethodPost, "/api/v1/recipes", map[string]any{
			"title":             "Tempe Orek Kilat",
			"description":       "Lauk hemat satu papan tempe untuk anak kos.",
			"category_id":       catID,
			"servings":          2,
			"cook_time_minutes": 15,
			"ingredients":       []map[string]any{{"qty": 1, "unit": "papan", "name": "tempe"}},
			"steps":             []map[string]any{{"step_number": 1, "instruction": "Goreng tempe lalu tumis bumbu."}},
		}, memberCookie)
		if res.Code != http.StatusCreated {
			t.Fatalf("create recipe got %d: %s", res.Code, res.Body.String())
		}
		var env struct {
			Data syncs.EnrichedRecipe `json:"data"`
		}
		_ = json.Unmarshal(res.Body.Bytes(), &env)
		recipeID = env.Data.ID.String()
		if env.Data.VisibilityStatus != "pending" {
			t.Fatalf("expected member recipe to start as pending, got %s", env.Data.VisibilityStatus)
		}

		// Member sees pending notification
		notifRes := doReq(t, h, http.MethodGet, "/api/v1/notifications", nil, memberCookie)
		if notifRes.Code != http.StatusOK || !strings.Contains(notifRes.Body.String(), "recipe_pending") {
			t.Fatalf("expected pending notification, got %d: %s", notifRes.Code, notifRes.Body.String())
		}

		// Admin also receives pending recipe notification
		adminNotifRes := doReq(t, h, http.MethodGet, "/api/v1/notifications", nil, adminCookie)
		if adminNotifRes.Code != http.StatusOK || !strings.Contains(adminNotifRes.Body.String(), "Pengajuan Resep Baru") {
			t.Fatalf("expected admin pending recipe notification, got %d: %s", adminNotifRes.Code, adminNotifRes.Body.String())
		}

		// Admin approves the pending recipe
		modRes := doReq(t, h, http.MethodPatch, "/api/v1/admin/recipes/"+recipeID+"/moderate", map[string]any{
			"decision": "approve",
		}, adminCookie)
		if modRes.Code != http.StatusOK {
			t.Fatalf("admin moderate approve failed: %d %s", modRes.Code, modRes.Body.String())
		}

		searchRes := doReq(t, h, http.MethodGet, "/api/v1/recipes?q=Tempe&max_time=15", nil)
		if searchRes.Code != http.StatusOK || !strings.Contains(searchRes.Body.String(), "Tempe Orek Kilat") {
			t.Fatalf("expected recipe in search results")
		}
	})

	// 7. Non-author toggles favorite & adds review (author self-favorite is forbidden)
	t.Run("7_Member_favorites_and_reviews_recipe", func(t *testing.T) {
		selfFavRes := doReq(t, h, http.MethodPost, "/api/v1/favorites/"+recipeID, nil, memberCookie)
		if selfFavRes.Code != http.StatusForbidden {
			t.Fatalf("expected 403 on self-favorite, got %d %s", selfFavRes.Code, selfFavRes.Body.String())
		}
		favRes := doReq(t, h, http.MethodPost, "/api/v1/favorites/"+recipeID, nil, adminCookie)
		if favRes.Code != http.StatusOK || !strings.Contains(favRes.Body.String(), `"favorited":true`) {
			t.Fatalf("toggle favorite failed: %d %s", favRes.Code, favRes.Body.String())
		}
		revRes := doReq(t, h, http.MethodPost, "/api/v1/recipes/"+recipeID+"/reviews", map[string]any{
			"rating":  5,
			"comment": "Enak banget dan super hemat!",
		}, adminCookie)
		if revRes.Code != http.StatusCreated {
			t.Fatalf("add review failed: %d %s", revRes.Code, revRes.Body.String())
		}
		var revEnv struct {
			Data syncs.EnrichedReview `json:"data"`
		}
		_ = json.Unmarshal(revRes.Body.Bytes(), &revEnv)
		ownerNotifRes := doReq(t, h, http.MethodGet, "/api/v1/notifications", nil, memberCookie)
		if ownerNotifRes.Code != http.StatusOK || !strings.Contains(ownerNotifRes.Body.String(), "recipe_reviewed") {
			t.Fatalf("expected recipe_reviewed notification for recipe owner, got %d: %s", ownerNotifRes.Code, ownerNotifRes.Body.String())
		}
		repRevRes := doReq(t, h, http.MethodPost, "/api/v1/reports", map[string]any{
			"target_id":   revEnv.Data.ID.String(),
			"target_type": "review",
			"reason":      "Ulasan ini mengandung spam.",
		}, memberCookie)
		if repRevRes.Code != http.StatusCreated {
			t.Fatalf("submit review report failed: %d %s", repRevRes.Code, repRevRes.Body.String())
		}
		adminNotifRes := doReq(t, h, http.MethodGet, "/api/v1/notifications", nil, adminCookie)
		if adminNotifRes.Code != http.StatusOK || !strings.Contains(adminNotifRes.Body.String(), "review_reported") {
			t.Fatalf("expected review_reported notification for admin, got %d: %s", adminNotifRes.Code, adminNotifRes.Body.String())
		}
	})

	// 8. Non-author reports recipe -> Admin hides target -> hidden from public (author self-report is forbidden)
	t.Run("8_Report_and_Admin_hide_removes_from_public_search", func(t *testing.T) {
		selfRepRes := doReq(t, h, http.MethodPost, "/api/v1/reports", map[string]any{
			"target_id":   recipeID,
			"target_type": "recipe",
			"reason":      "Perlu dicek ulang takarannya.",
		}, memberCookie)
		if selfRepRes.Code != http.StatusForbidden {
			t.Fatalf("expected 403 on self-report, got %d", selfRepRes.Code)
		}
		repRes := doReq(t, h, http.MethodPost, "/api/v1/reports", map[string]any{
			"target_id":   recipeID,
			"target_type": "recipe",
			"reason":      "Perlu dicek ulang takarannya.",
		}, adminCookie)
		if repRes.Code != http.StatusCreated {
			t.Fatalf("submit report failed: %d", repRes.Code)
		}
		var repEnv struct {
			Data moderation.Report `json:"data"`
		}
		_ = json.Unmarshal(repRes.Body.Bytes(), &repEnv)

		res := doReq(t, h, http.MethodPatch, "/api/v1/admin/reports/"+repEnv.Data.ID.String(), map[string]string{
			"action": "hide",
		}, adminCookie)
		if res.Code != http.StatusOK || !strings.Contains(res.Body.String(), "resolved_hidden") {
			t.Fatalf("resolve report failed: %d %s", res.Code, res.Body.String())
		}

		getRes := doReq(t, h, http.MethodGet, "/api/v1/recipes/"+recipeID, nil)
		if getRes.Code != http.StatusNotFound {
			t.Fatalf("hidden recipe should return 404 to visitor, got %d", getRes.Code)
		}
	})

	// 9. Remaining endpoints (Login, Logout, Mine, Update, Visibility, Delete, Favorites, Reviews, Admin Users/Categories)
	t.Run("9_Full_lifecycle_endpoints_coverage", func(t *testing.T) {
		loginRes := doReq(t, h, http.MethodPost, "/api/v1/auth/login", map[string]string{
			"email": "sari@test.id", "password": "Password123!",
		})
		if loginRes.Code != http.StatusOK {
			t.Fatalf("login got %d", loginRes.Code)
		}
		var newCookie *http.Cookie
		for _, c := range loginRes.Result().Cookies() {
			if c.Name == "resepku_session" {
				newCookie = c
			}
		}
		_ = doReq(t, h, http.MethodPost, "/api/v1/auth/logout", nil, newCookie)

		visRes := doReq(t, h, http.MethodPatch, "/api/v1/recipes/"+recipeID+"/visibility", map[string]string{
			"visibility_status": "published",
		}, adminCookie)
		if visRes.Code != http.StatusOK {
			t.Fatalf("visibility got %d", visRes.Code)
		}

		if r := doReq(t, h, http.MethodGet, "/api/v1/recipes/mine", nil, memberCookie); r.Code != http.StatusOK {
			t.Fatalf("mine got %d", r.Code)
		}
		if r := doReq(t, h, http.MethodPut, "/api/v1/recipes/"+recipeID, map[string]any{
			"title":             "Tempe Orek Updated",
			"description":       "Lauk hemat satu papan tempe yang diperbarui.",
			"category_id":       catID,
			"servings":          3,
			"cook_time_minutes": 20,
			"ingredients":       []map[string]any{{"qty": 1, "unit": "papan", "name": "tempe"}},
			"steps":             []map[string]any{{"step_number": 1, "instruction": "Tumis tempe."}},
		}, memberCookie); r.Code != http.StatusOK {
			t.Fatalf("update recipe got %d", r.Code)
		}

		if r := doReq(t, h, http.MethodGet, "/api/v1/favorites", nil, memberCookie); r.Code != http.StatusOK {
			t.Fatalf("list favs got %d", r.Code)
		}
		if r := doReq(t, h, http.MethodDelete, "/api/v1/favorites/"+recipeID, nil, memberCookie); r.Code != http.StatusOK {
			t.Fatalf("del fav got %d", r.Code)
		}

		revsRes := doReq(t, h, http.MethodGet, "/api/v1/recipes/"+recipeID+"/reviews", nil)
		if revsRes.Code != http.StatusOK {
			t.Fatalf("list reviews got %d", revsRes.Code)
		}
		var revsEnv struct {
			Data []syncs.EnrichedReview `json:"data"`
		}
		_ = json.Unmarshal(revsRes.Body.Bytes(), &revsEnv)
		if len(revsEnv.Data) > 0 {
			if r := doReq(t, h, http.MethodDelete, "/api/v1/reviews/"+revsEnv.Data[0].ID.String(), nil, adminCookie); r.Code != http.StatusOK {
				t.Fatalf("del review got %d", r.Code)
			}
		}

		if r := doReq(t, h, http.MethodGet, "/api/v1/admin/reports", nil, adminCookie); r.Code != http.StatusOK {
			t.Fatalf("admin reports got %d", r.Code)
		}
		usersRes := doReq(t, h, http.MethodGet, "/api/v1/admin/users", nil, adminCookie)
		if usersRes.Code != http.StatusOK {
			t.Fatalf("admin users got %d", usersRes.Code)
		}
		var usersEnv struct {
			Data []auth.User `json:"data"`
		}
		_ = json.Unmarshal(usersRes.Body.Bytes(), &usersEnv)
		for _, usr := range usersEnv.Data {
			if usr.Email == "sari@test.id" {
				if r := doReq(t, h, http.MethodPatch, "/api/v1/admin/users/"+usr.ID.String()+"/role", map[string]string{
					"role": "member",
				}, adminCookie); r.Code != http.StatusOK {
					t.Fatalf("update role got %d", r.Code)
				}
			}
		}

		if r := doReq(t, h, http.MethodDelete, "/api/v1/recipes/"+recipeID, nil, memberCookie); r.Code != http.StatusOK {
			t.Fatalf("delete recipe got %d", r.Code)
		}
		if r := doReq(t, h, http.MethodPut, "/api/v1/categories/"+catID, map[string]string{
			"name": "Menu Kos Updated", "description": "Deskripsi baru",
		}, adminCookie); r.Code != http.StatusOK {
			t.Fatalf("update category got %d", r.Code)
		}
		if r := doReq(t, h, http.MethodDelete, "/api/v1/categories/"+catID, nil, adminCookie); r.Code != http.StatusOK {
			t.Fatalf("delete category got %d", r.Code)
		}
	})
}
